import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTO_FLAG_THRESHOLD, DEMO_USER_COOKIE } from "@/lib/constants";
import { buildSeed } from "@/lib/db/seed";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
  headers: async () => ({ get: () => null }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const seed = buildSeed();
const admin = seed.users.find((u) => u.role === "admin");
const [ayu, komang, wayan] = seed.users.filter((u) => u.role === "user");
if (!admin) throw new Error("The seed needs an admin");
const signedOut = /^NEXT_REDIRECT;.*;\/en\/sign-in;/;
const forbidden = /^NEXT_HTTP_ERROR_FALLBACK;403/;

async function load() {
  vi.resetModules();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
  return {
    db: (await import("@/lib/db")).db,
    schema: await import("@/lib/db/schema"),
    actions: await import("@/lib/actions/admin"),
    flagActions: await import("@/lib/actions/flags"),
    queries: await import("@/lib/queries/admin"),
    auth: await import("@/lib/auth"),
    places: await import("@/lib/queries/places"),
    filters: await import("@/lib/validations/place-filters"),
  };
}
type Ctx = Awaited<ReturnType<typeof load>>;

const signIn = (user: { id: string }) => jar.set(DEMO_USER_COOKIE, user.id);

async function freshPlace({ db, schema }: Ctx, name: string) {
  const [place] = await db
    .insert(schema.places)
    .values({
      name,
      slug: `test-${crypto.randomUUID()}`,
      description: "Nasi campur dengan sambal matah, ramai saat makan siang.",
      lat: "-8.6481",
      lng: "115.1385",
      area: "Ubud",
      category: "warung",
      priceRange: "<20k",
      submittedBy: ayu.id,
    })
    .returning();
  return place;
}

async function statusOf({ db, schema }: Ctx, id: string) {
  const [row] = await db
    .select({ status: schema.places.status })
    .from(schema.places)
    .where(eq(schema.places.id, id));
  return row.status;
}

/** Reports a place from enough different accounts to hide it. */
async function reportUntilHidden(ctx: Ctx, placeId: string) {
  const reporters = [ayu, komang, wayan].slice(0, AUTO_FLAG_THRESHOLD);
  for (const reporter of reporters) {
    signIn(reporter);
    await ctx.flagActions.submitFlag({
      targetType: "place",
      targetId: placeId,
      reason: "Sudah tutup permanen",
    });
  }
}

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

// The goal: admin actions and pages are for admins only, checked on the server.
describe("who may use the admin actions", () => {
  const input = (id: string) => ({
    targetType: "place",
    targetId: id,
    decision: "remove",
  });

  it("sends a signed-out visitor to sign in and changes nothing", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Admin Keluar");
    await expect(ctx.actions.moderate(input(place.id))).rejects.toMatchObject({
      digest: expect.stringMatching(signedOut),
    });
    expect(await statusOf(ctx, place.id)).toBe("active");
  });

  it("refuses a member with a 403 and changes nothing", async () => {
    signIn(komang);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Admin Member");
    await expect(ctx.actions.moderate(input(place.id))).rejects.toMatchObject({
      digest: expect.stringMatching(forbidden),
    });
    await expect(
      ctx.actions.changeUserAccess({ userId: ayu.id, change: "promote" }),
    ).rejects.toMatchObject({ digest: expect.stringMatching(forbidden) });
    expect(await statusOf(ctx, place.id)).toBe("active");
  });
});

// The goal: the flagged queue offers keep and remove; place management offers remove and restore.
describe("moderate", () => {
  it("keeps a hidden place: it shows again and leaves the queue", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Dijaga");
    await reportUntilHidden(ctx, place.id);
    expect(await statusOf(ctx, place.id)).toBe("flagged");
    expect(
      (await ctx.queries.getReportQueue()).find((i) => i.targetId === place.id),
    ).toMatchObject({ hidden: true, placeName: "Warung Dijaga", excerpt: "" });

    signIn(admin);
    const result = await ctx.actions.moderate({
      targetType: "place",
      targetId: place.id,
      decision: "keep",
    });
    expect(result).toEqual({ success: true, data: { status: "active" } });
    expect(await statusOf(ctx, place.id)).toBe("active");
    expect(
      (await ctx.queries.getReportQueue()).some((i) => i.targetId === place.id),
    ).toBe(false);
    expect((await ctx.queries.getAdminStats()).reports).toBe(0);
  });

  it("keeps a place that is still on the map with fewer than three reports", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Satu Laporan");
    signIn(komang);
    await ctx.flagActions.submitFlag({
      targetType: "place",
      targetId: place.id,
      reason: "Sudah tutup",
    });
    expect(await statusOf(ctx, place.id)).toBe("active");
    expect(
      (await ctx.queries.getReportQueue()).some((i) => i.targetId === place.id),
    ).toBe(true);

    signIn(admin);
    expect(
      await ctx.actions.moderate({
        targetType: "place",
        targetId: place.id,
        decision: "keep",
      }),
    ).toEqual({ success: true, data: { status: "active" } });
    expect(
      (await ctx.queries.getReportQueue()).some((i) => i.targetId === place.id),
    ).toBe(false);
  });

  it("does not bring a removed place back when an admin keeps it", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Dihapus Dijaga");
    signIn(admin);
    const target = { targetType: "place", targetId: place.id } as const;
    await ctx.actions.moderate({ ...target, decision: "remove" });
    expect(
      await ctx.actions.moderate({ ...target, decision: "keep" }),
    ).toMatchObject({ success: false });
    expect(await statusOf(ctx, place.id)).toBe("removed");
  });

  it("removes a reported review and closes its reports, then restores it", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Ulasan Dilaporkan");
    const [review] = await ctx.db
      .insert(ctx.schema.reviews)
      .values({ placeId: place.id, userId: wayan.id, rating: 1, body: "Spam" })
      .returning();
    signIn(komang);
    await ctx.flagActions.submitFlag({
      targetType: "review",
      targetId: review.id,
      reason: "Spam atau tidak pantas",
    });
    // The queue names the place the review is on, so a review is known even without its text.
    expect(await ctx.queries.getReportQueue()).toMatchObject([
      { targetId: review.id, placeName: place.name, excerpt: "Spam" },
    ]);

    signIn(admin);
    const target = { targetType: "review", targetId: review.id } as const;
    await ctx.actions.moderate({ ...target, decision: "remove" });
    const [removed] = await ctx.db
      .select()
      .from(ctx.schema.reviews)
      .where(eq(ctx.schema.reviews.id, review.id));
    expect(removed.status).toBe("removed");
    expect(await ctx.queries.getReportQueue()).toEqual([]);

    await ctx.actions.moderate({ ...target, decision: "restore" });
    const [back] = await ctx.db
      .select()
      .from(ctx.schema.reviews)
      .where(eq(ctx.schema.reviews.id, review.id));
    expect(back.status).toBe("active");
  });

  it("removes a place from the map and restores it from place management", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Dihapus Lalu Pulih");
    signIn(admin);
    const target = { targetType: "place", targetId: place.id } as const;

    await ctx.actions.moderate({ ...target, decision: "remove" });
    const mapped = () =>
      ctx.places
        .listPlaces(ctx.filters.NO_FILTERS)
        .then((all) => all.some((p) => p.id === place.id));
    expect(await mapped()).toBe(false);
    expect(
      (await ctx.queries.getAdminPlaces("dihapus lalu")).map((p) => [
        p.name,
        p.status,
      ]),
    ).toEqual([["Warung Dihapus Lalu Pulih", "removed"]]);

    await ctx.actions.moderate({ ...target, decision: "restore" });
    expect(await mapped()).toBe(true);
  });

  it("refuses to restore a place that was never removed, and a made-up id", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Aktif Saja");
    signIn(admin);
    expect(
      await ctx.actions.moderate({
        targetType: "place",
        targetId: place.id,
        decision: "restore",
      }),
    ).toMatchObject({ success: false });
    expect(
      await ctx.actions.moderate({
        targetType: "place",
        targetId: "not-an-id",
        decision: "remove",
      }),
    ).toMatchObject({ success: false });
  });
});

// The goal: user management promotes to admin; suspend is the smallest schema change (users.suspended).
describe("changeUserAccess", () => {
  it("promotes a member to admin, who can then open admin pages", async () => {
    const ctx = await load();
    signIn(admin);
    const result = await ctx.actions.changeUserAccess({
      userId: ayu.id,
      change: "promote",
    });
    expect(result).toEqual({
      success: true,
      data: { role: "admin", suspended: false },
    });
    signIn(ayu);
    expect((await ctx.auth.requireAdmin()).id).toBe(ayu.id);
  });

  it("demotes an admin back to member, but never yourself", async () => {
    const ctx = await load();
    signIn(admin);
    await ctx.actions.changeUserAccess({ userId: ayu.id, change: "promote" });
    expect(
      await ctx.actions.changeUserAccess({ userId: ayu.id, change: "demote" }),
    ).toEqual({ success: true, data: { role: "user", suspended: false } });
    signIn(ayu);
    await expect(ctx.auth.requireAdmin()).rejects.toMatchObject({
      digest: expect.stringMatching(forbidden),
    });
    signIn(admin);
    expect(
      await ctx.actions.changeUserAccess({
        userId: admin.id,
        change: "demote",
      }),
    ).toMatchObject({ success: false });
  });

  it("suspends a member, who is then refused account pages, and reinstates them", async () => {
    const ctx = await load();
    signIn(admin);
    await ctx.actions.changeUserAccess({ userId: wayan.id, change: "suspend" });
    signIn(wayan);
    await expect(ctx.auth.requireUser()).rejects.toMatchObject({
      digest: expect.stringMatching(forbidden),
    });
    expect((await ctx.auth.getCurrentUser())?.suspended).toBe(true);

    signIn(admin);
    await ctx.actions.changeUserAccess({
      userId: wayan.id,
      change: "reinstate",
    });
    signIn(wayan);
    expect((await ctx.auth.requireUser()).id).toBe(wayan.id);
  });

  it("never suspends an admin", async () => {
    const ctx = await load();
    signIn(admin);
    expect(
      await ctx.actions.changeUserAccess({
        userId: admin.id,
        change: "suspend",
      }),
    ).toMatchObject({ success: false });
  });
});

describe("admin lists", () => {
  it("counts each user's places and reviews without removed ones", async () => {
    const ctx = await load();
    const list = await ctx.queries.getAdminUsers();
    const mine = seed.places.filter((p) => p.submittedBy === komang.id).length;
    const row = list.find((u) => u.id === komang.id);
    expect(row).toMatchObject({
      username: komang.username,
      places: mine,
      reviews: seed.reviews.filter((r) => r.userId === komang.id).length,
    });
    expect(row).not.toHaveProperty("clerkId");
  });
});
