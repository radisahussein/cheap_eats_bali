import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import { freshPlace, komang, wayan } from "./community-fixtures";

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
    reviews: await import("@/lib/actions/reviews"),
    votes: await import("@/lib/actions/votes"),
    flags: await import("@/lib/actions/flags"),
    detail: await import("@/lib/queries/place-detail"),
  };
}
type Ctx = Awaited<ReturnType<typeof load>>;

const signIn = (user: { id: string }) => jar.set(DEMO_USER_COOKIE, user.id);

/** Komang reviews a fresh place; returns the place and the review's id. */
async function komangReviews(ctx: Ctx, name: string) {
  signIn(komang);
  const place = await freshPlace(ctx, name);
  const result = await ctx.reviews.submitReview({
    placeId: place.id,
    rating: 2,
    body: "Nasinya dingin, sambalnya kurang pedas.",
  });
  if (!result.success) throw new Error(result.error);
  return { place, reviewId: result.data.id };
}

async function reviewRows(ctx: Ctx, id: string) {
  return ctx.db
    .select({ status: ctx.schema.reviews.status })
    .from(ctx.schema.reviews)
    .where(eq(ctx.schema.reviews.id, id));
}

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

// Story 15: a member manages their own history, which includes taking back a review they wrote.
describe("deleteReview", () => {
  it("takes back the writer's review with its helpful marks and reports, so they can write a new one", async () => {
    const ctx = await load();
    const { place, reviewId } = await komangReviews(ctx, "Warung Hapus Ulasan");
    signIn(wayan);
    await ctx.votes.toggleReviewVote(reviewId);
    await ctx.flags.submitFlag({
      targetType: "review",
      targetId: reviewId,
      reason: "Spam or offensive",
    });

    signIn(komang);
    expect(await ctx.reviews.deleteReview(reviewId)).toEqual({
      success: true,
      data: { id: reviewId },
    });
    expect((await ctx.detail.getPlaceDetail(place.id))?.reviews).toEqual([]);
    expect(await reviewRows(ctx, reviewId)).toEqual([]);
    expect(
      await ctx.db
        .select()
        .from(ctx.schema.flags)
        .where(eq(ctx.schema.flags.targetId, reviewId)),
    ).toEqual([]);
    expect(
      await ctx.db
        .select()
        .from(ctx.schema.reviewVotes)
        .where(eq(ctx.schema.reviewVotes.reviewId, reviewId)),
    ).toEqual([]);

    const again = await ctx.reviews.submitReview({
      placeId: place.id,
      rating: 4,
      body: "Datang lagi, kali ini nasinya hangat.",
    });
    expect(again.success).toBe(true);
  });

  it("refuses another member's review and sends a signed-out visitor to sign in", async () => {
    const ctx = await load();
    const { reviewId } = await komangReviews(ctx, "Warung Bukan Milikmu");

    signIn(wayan);
    expect(await ctx.reviews.deleteReview(reviewId)).toEqual({
      success: false,
      error: "That review cannot be deleted.",
    });
    jar.clear();
    await expect(ctx.reviews.deleteReview(reviewId)).rejects.toMatchObject({
      digest: expect.stringMatching(/\/en\/sign-in;/),
    });
    expect(await reviewRows(ctx, reviewId)).toEqual([{ status: "active" }]);
  });

  it("leaves a review an admin removed, so the writer cannot wipe it and post again", async () => {
    const ctx = await load();
    const { reviewId } = await komangReviews(ctx, "Warung Sudah Dihapus Admin");
    await ctx.db
      .update(ctx.schema.reviews)
      .set({ status: "removed" })
      .where(eq(ctx.schema.reviews.id, reviewId));

    expect(await ctx.reviews.deleteReview(reviewId)).toMatchObject({
      success: false,
    });
    expect(await reviewRows(ctx, reviewId)).toEqual([{ status: "removed" }]);
  });
});
