import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTO_FLAG_THRESHOLD, DEMO_USER_COOKIE } from "@/lib/constants";
import { ayu, freshPlace, komang, putu, wayan } from "./community-fixtures";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
  headers: async () => ({ get: () => null }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

async function load() {
  vi.resetModules();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
  const { db } = await import("@/lib/db");
  return {
    db,
    schema: await import("@/lib/db/schema"),
    flags: await import("@/lib/actions/flags"),
    list: await import("@/lib/queries/places"),
    filters: await import("@/lib/validations/place-filters"),
  };
}
type Ctx = Awaited<ReturnType<typeof load>>;

const signIn = (user: { id: string }) => jar.set(DEMO_USER_COOKIE, user.id);

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

// The goal: anyone can report; three or more unresolved reports hide the target until an admin decides.
describe("submitFlag", () => {
  const report = (ctx: Ctx, targetType: "place" | "review", targetId: string) =>
    ctx.flags.submitFlag({ targetType, targetId, reason: "Sudah tutup" });
  const statusOf = async (ctx: Ctx, placeId: string) =>
    (
      await ctx.db
        .select({ status: ctx.schema.places.status })
        .from(ctx.schema.places)
        .where(eq(ctx.schema.places.id, placeId))
    )[0].status;

  it("hides a place at the third unresolved report from different people, and not before", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Tiga");
    const reporters = [komang, wayan, putu];
    expect(AUTO_FLAG_THRESHOLD).toBe(reporters.length);
    for (const [i, reporter] of reporters.entries()) {
      signIn(reporter);
      const result = await report(ctx, "place", place.id);
      expect(result).toEqual({
        success: true,
        data: { hidden: i === reporters.length - 1 },
      });
      expect(await statusOf(ctx, place.id)).toBe(
        i === reporters.length - 1 ? "flagged" : "active",
      );
    }
  });

  it("counts one person's repeat reports once", async () => {
    signIn(komang);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Berulang");
    for (let i = 0; i < 4; i++) await report(ctx, "place", place.id);
    expect(await statusOf(ctx, place.id)).toBe("active");
  });

  it("takes reports from signed-out visitors", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Anonim");
    expect(await report(ctx, "place", place.id)).toMatchObject({
      success: true,
    });
    const [flag] = await ctx.db
      .select()
      .from(ctx.schema.flags)
      .where(eq(ctx.schema.flags.targetId, place.id));
    expect(flag.reportedBy).toBeNull();
  });

  it("never hides anything on signed-out reports alone, however many arrive", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Anonim Banyak");
    for (let i = 0; i < AUTO_FLAG_THRESHOLD + 2; i++) {
      expect(await report(ctx, "place", place.id)).toMatchObject({
        success: true,
        data: { hidden: false },
      });
    }
    expect(await statusOf(ctx, place.id)).toBe("active");
    const stored = await ctx.db
      .select()
      .from(ctx.schema.flags)
      .where(eq(ctx.schema.flags.targetId, place.id));
    expect(stored).toHaveLength(AUTO_FLAG_THRESHOLD + 2);
  });

  it("ignores resolved reports when counting", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Selesai");
    signIn(komang);
    await report(ctx, "place", place.id);
    signIn(wayan);
    await report(ctx, "place", place.id);
    await ctx.db
      .update(ctx.schema.flags)
      .set({ resolved: true })
      .where(eq(ctx.schema.flags.targetId, place.id));
    signIn(putu);
    expect(await report(ctx, "place", place.id)).toMatchObject({
      data: { hidden: false },
    });
    expect(await statusOf(ctx, place.id)).toBe("active");
  });

  // Suspending a member shuts them out of the community, so their reports must not help hide anything.
  it("does not count a suspended member's report toward hiding", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Ditangguhkan");
    const suspend = (suspended: boolean) =>
      ctx.db
        .update(ctx.schema.users)
        .set({ suspended })
        .where(eq(ctx.schema.users.id, putu.id));
    // The database outlives this test, so Putu is reinstated for the tests after it.
    await suspend(true);
    try {
      for (const reporter of [komang, wayan, putu]) {
        signIn(reporter);
        expect(await report(ctx, "place", place.id)).toMatchObject({
          success: true,
          data: { hidden: false },
        });
      }
      expect(await statusOf(ctx, place.id)).toBe("active");
    } finally {
      await suspend(false);
    }
  });

  it("hides a review at three reports and it leaves the place's rating", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Ulasan");
    const [review] = await ctx.db
      .insert(ctx.schema.reviews)
      .values({ placeId: place.id, userId: ayu.id, rating: 1 })
      .returning();
    for (const reporter of [komang, wayan, putu]) {
      signIn(reporter);
      await report(ctx, "review", review.id);
    }
    const [row] = await ctx.db
      .select()
      .from(ctx.schema.reviews)
      .where(
        and(
          eq(ctx.schema.reviews.id, review.id),
          eq(ctx.schema.reviews.status, "flagged"),
        ),
      );
    expect(row).toBeDefined();
    const listed = await ctx.list.listPlaces(ctx.filters.NO_FILTERS);
    expect(listed.find((p) => p.id === place.id)).toMatchObject({
      rating: null,
      reviewCount: 0,
    });
  });

  it("rejects a reason that is too short and a target that does not exist", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Lapor Salah");
    expect(
      await ctx.flags.submitFlag({
        targetType: "place",
        targetId: place.id,
        reason: "no",
      }),
    ).toMatchObject({ success: false });
    expect(
      await report(ctx, "place", "00000000-0000-4000-8000-000000000000"),
    ).toMatchObject({ success: false });
  });
});
