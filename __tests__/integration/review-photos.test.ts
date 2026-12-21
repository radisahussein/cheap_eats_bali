import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CLOUDINARY_FOLDER, DEMO_USER_COOKIE } from "@/lib/constants";
import { freshPlace, komang, wayan } from "./community-fixtures";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const CLOUDINARY = {
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "demo",
  CLOUDINARY_API_KEY: "123456",
  CLOUDINARY_API_SECRET: "secret",
};

async function load(env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const { db } = await import("@/lib/db");
  return {
    db,
    schema: await import("@/lib/db/schema"),
    reviews: await import("@/lib/actions/reviews"),
    detail: await import("@/lib/queries/place-detail"),
  };
}

/** A photo uploaded with parameters signed for this member. */
const uploadedFor = async (userId: string) => {
  const { signUpload } = await import("@/lib/cloudinary");
  return { publicId: signUpload(userId).public_id };
};

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

// The spec: a review takes optional photos, uploaded through signed Cloudinary uploads.
describe("submitReview with photos", () => {
  it("keeps the photos on the review, with addresses built on the server, and off the place's own photos", async () => {
    jar.set(DEMO_USER_COOKIE, komang.id);
    const ctx = await load(CLOUDINARY);
    const photo = await uploadedFor(komang.id);
    const place = await freshPlace(ctx, "Warung Foto Ulasan");
    const result = await ctx.reviews.submitReview({
      placeId: place.id,
      rating: 5,
      body: "Sate lilitnya mantap.",
      photos: [{ ...photo, url: "https://evil.example/x.jpg" }],
    });
    if (!result.success) throw new Error(result.error);

    const shown = await ctx.detail.getPlaceDetail(place.id);
    expect(shown?.reviews[0].photos).toEqual([
      `https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_1200/${photo.publicId}`,
    ]);
    expect(shown?.photos).toEqual([]);
  });

  it("writes no review when photo upload is not set up, or for an id this app did not sign", async () => {
    jar.set(DEMO_USER_COOKIE, wayan.id);
    await load(CLOUDINARY);
    const photo = await uploadedFor(wayan.id);
    // load() keeps the variables an earlier load set.
    vi.unstubAllEnvs();
    const off = await load();
    const place = await freshPlace(off, "Warung Foto Ditolak");
    expect(
      await off.reviews.submitReview({
        placeId: place.id,
        rating: 4,
        photos: [photo],
      }),
    ).toMatchObject({ success: false });

    const on = await load(CLOUDINARY);
    expect(
      await on.reviews.submitReview({
        placeId: place.id,
        rating: 4,
        photos: [{ publicId: `${CLOUDINARY_FOLDER}/abc` }],
      }),
    ).toMatchObject({ success: false });
    expect(
      await on.db
        .select()
        .from(on.schema.reviews)
        .where(eq(on.schema.reviews.placeId, place.id)),
    ).toHaveLength(0);
  });
});
