import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import { buildSeed } from "@/lib/db/seed";
import { freshPlace } from "./community-fixtures";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const seed = buildSeed();
const admin = seed.users.find((u) => u.role === "admin");
const member = seed.users.find((u) => u.role === "user");
if (!admin || !member) throw new Error("The seed needs an admin and a member");

async function load() {
  vi.resetModules();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
  return {
    db: (await import("@/lib/db")).db,
    schema: await import("@/lib/db/schema"),
    actions: await import("@/lib/actions/admin"),
    queries: await import("@/lib/queries/admin"),
    detail: await import("@/lib/queries/place-detail"),
  };
}

// A reported fix: the warung moved down the road, got cheaper, and its name was misspelt.
const fixed = {
  name: "Warung Nasi Bu Komang",
  description: "Nasi campur Bali dengan sate lilit, buka dari pagi.",
  lat: -8.5069,
  lng: 115.2625,
  area: "Ubud",
  category: "warung",
  priceRange: "<20k",
  priceNotes: "Nasi campur 18rb",
  cuisineTags: ["bali"],
};

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

// The spec: admin place management can edit any place.
describe("updatePlace", () => {
  it("lets an admin change every detail and the spot of any place, keeping who added it", async () => {
    jar.set(DEMO_USER_COOKIE, admin.id);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Nasi Bu Komag");
    const result = await ctx.actions.updatePlace({ ...fixed, id: place.id });
    expect(result).toEqual({ success: true, data: { id: place.id } });

    const shown = await ctx.detail.getPlaceDetail(place.id);
    expect(shown).toMatchObject({ ...fixed, cuisineTags: ["bali"] });
    expect(shown?.submitter?.username).not.toBe(admin.username);
    expect(await ctx.queries.getEditablePlace(place.id)).toMatchObject({
      values: { name: fixed.name, priceNotes: fixed.priceNotes },
      point: { lat: fixed.lat, lng: fixed.lng },
    });
  });

  // The critique: "Prices as of" showed the day a place was added, even after an admin changed its prices.
  it("dates the price list to an admin's price edit, and keeps the date through other edits", async () => {
    jar.set(DEMO_USER_COOKIE, admin.id);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Harga Lama");
    const added = new Date("2026-09-01T02:00:00Z");
    await ctx.db
      .update(ctx.schema.places)
      .set({ createdAt: added, priceNotes: "Nasi campur 15rb" })
      .where(eq(ctx.schema.places.id, place.id));
    const unchanged = {
      ...fixed,
      priceRange: "<20k",
      priceNotes: "Nasi campur 15rb",
    };

    await ctx.actions.updatePlace({ ...unchanged, id: place.id });
    expect(
      (await ctx.detail.getPlaceDetail(place.id))?.pricesUpdatedAt,
    ).toEqual(added);

    const edited = new Date();
    await ctx.actions.updatePlace({
      ...unchanged,
      id: place.id,
      priceNotes: "Nasi campur 18rb",
    });
    const repriced = await ctx.detail.getPlaceDetail(place.id);
    expect(repriced?.pricesUpdatedAt.getTime()).toBeGreaterThanOrEqual(
      edited.getTime(),
    );
    expect(repriced?.createdAt).toEqual(added);
  });

  it("refuses a member and a signed-out visitor, and changes nothing", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Tidak Diubah");
    await expect(
      ctx.actions.updatePlace({ ...fixed, id: place.id }),
    ).rejects.toMatchObject({
      digest: expect.stringMatching(/\/en\/sign-in;/),
    });
    jar.set(DEMO_USER_COOKIE, member.id);
    await expect(
      ctx.actions.updatePlace({ ...fixed, id: place.id }),
    ).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_HTTP_ERROR_FALLBACK;403/),
    });
    expect((await ctx.detail.getPlaceDetail(place.id))?.name).toBe(
      "Warung Tidak Diubah",
    );
  });

  it("names the fields at fault and changes nothing for a spot outside Bali", async () => {
    jar.set(DEMO_USER_COOKIE, admin.id);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Tetap Di Bali");
    const result = await ctx.actions.updatePlace({
      ...fixed,
      id: place.id,
      lat: -6.2,
      name: "x",
    });
    expect(result).toMatchObject({
      success: false,
      fields: ["location", "name"],
    });
    expect((await ctx.detail.getPlaceDetail(place.id))?.name).toBe(
      "Warung Tetap Di Bali",
    );
  });

  it("says so for a place that does not exist", async () => {
    jar.set(DEMO_USER_COOKIE, admin.id);
    const ctx = await load();
    const missing = "00000000-0000-4000-8000-000000000000";
    expect(
      await ctx.actions.updatePlace({ ...fixed, id: missing }),
    ).toMatchObject({ success: false });
    expect(await ctx.queries.getEditablePlace(missing)).toBeNull();
  });
});
