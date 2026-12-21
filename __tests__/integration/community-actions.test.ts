import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import { ayu, freshPlace, komang, putu, wayan } from "./community-fixtures";

const jar = new Map<string, string>();
const sent = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
  headers: async () => ({ get: (name: string) => sent.get(name) ?? null }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const signedOut = /^NEXT_REDIRECT;.*;\/en\/sign-in;/;

async function load() {
  vi.resetModules();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
  const { db } = await import("@/lib/db");
  return {
    db,
    schema: await import("@/lib/db/schema"),
    reviews: await import("@/lib/actions/reviews"),
    reactions: await import("@/lib/actions/reactions"),
    tags: await import("@/lib/actions/tags"),
    votes: await import("@/lib/actions/votes"),
    list: await import("@/lib/queries/places"),
    filters: await import("@/lib/validations/place-filters"),
  };
}
type Ctx = Awaited<ReturnType<typeof load>>;

const signIn = (user: { id: string }) => jar.set(DEMO_USER_COOKIE, user.id);

beforeEach(() => {
  jar.clear();
  sent.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// The goal: a signed-in person reviews a place once, with 1 to 5 stars, up to 3 emoji tags and optional text.
describe("submitReview", () => {
  it("sends a signed-out person to sign in", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Review Keluar");
    await expect(
      ctx.reviews.submitReview({ placeId: place.id, rating: 5 }),
    ).rejects.toMatchObject({ digest: expect.stringMatching(signedOut) });
  });

  it("saves the review and moves the place's rating and rank on the map", async () => {
    signIn(komang);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Review Naik");
    const before = await ctx.list.listPlaces(ctx.filters.NO_FILTERS);
    expect(before.find((p) => p.id === place.id)?.rating).toBeNull();

    const result = await ctx.reviews.submitReview({
      placeId: place.id,
      rating: 5,
      emojiTags: ["🔥", "💯"],
      body: "  Murah dan enak, sambalnya juara.  ",
      isAnonymous: true,
    });
    expect(result.success).toBe(true);

    const [saved] = await ctx.db
      .select()
      .from(ctx.schema.reviews)
      .where(eq(ctx.schema.reviews.placeId, place.id));
    expect(saved).toMatchObject({
      userId: komang.id,
      rating: 5,
      emojiTags: ["🔥", "💯"],
      body: "Murah dan enak, sambalnya juara.",
      isAnonymous: true,
    });
    const after = await ctx.list.listPlaces(ctx.filters.NO_FILTERS);
    expect(after.find((p) => p.id === place.id)).toMatchObject({
      rating: 5,
      reviewCount: 1,
    });
    // One 5-star review scores (3 * 3.5 + 5) / 4 = 3.875, above every unreviewed place.
    expect(after.findIndex((p) => p.id === place.id)).toBeLessThan(
      after.findIndex((p) => p.reviewCount === 0),
    );
  });

  it("refuses a second review of the same place and keeps the first", async () => {
    signIn(wayan);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Review Dua Kali");
    await ctx.reviews.submitReview({ placeId: place.id, rating: 4 });
    const again = await ctx.reviews.submitReview({
      placeId: place.id,
      rating: 1,
    });
    expect(again).toMatchObject({ success: false });
    const rows = await ctx.db
      .select()
      .from(ctx.schema.reviews)
      .where(eq(ctx.schema.reviews.placeId, place.id));
    expect(rows.map((r) => r.rating)).toEqual([4]);
  });

  it.each([
    ["a rating of 0", { rating: 0 }],
    ["a rating of 6", { rating: 6 }],
    ["four emoji tags", { rating: 3, emojiTags: ["🔥", "💯", "👍", "😐"] }],
    ["text over 2000 characters", { rating: 3, body: "a".repeat(2001) }],
  ])("writes nothing for %s", async (_, fields) => {
    signIn(putu);
    const ctx = await load();
    const place = await freshPlace(ctx, `Warung Review Salah ${_}`);
    const result = await ctx.reviews.submitReview({
      placeId: place.id,
      ...fields,
    });
    expect(result.success).toBe(false);
    expect(
      await ctx.db
        .select()
        .from(ctx.schema.reviews)
        .where(eq(ctx.schema.reviews.placeId, place.id)),
    ).toHaveLength(0);
  });

  it("refuses a place that is being reviewed", async () => {
    signIn(ayu);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Review Ditinjau");
    await ctx.db
      .update(ctx.schema.places)
      .set({ status: "flagged" })
      .where(eq(ctx.schema.places.id, place.id));
    const result = await ctx.reviews.submitReview({
      placeId: place.id,
      rating: 5,
    });
    expect(result.success).toBe(false);
  });
});

// The goal: emoji reactions may be anonymous, deduped per user or per salted IP hash.
describe("toggleReaction", () => {
  const react = (ctx: Ctx, placeId: string, emoji = "🔥") =>
    ctx.reactions.toggleReaction({ placeId, emoji });
  const rows = (ctx: Ctx, placeId: string) =>
    ctx.db
      .select()
      .from(ctx.schema.placeReactions)
      .where(eq(ctx.schema.placeReactions.placeId, placeId));

  it("lets a signed-out visitor react once per emoji and toggles it off the second time", async () => {
    sent.set("x-forwarded-for", "10.0.0.1, 203.0.113.7");
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Reaksi Anonim");
    expect(await react(ctx, place.id)).toEqual({
      success: true,
      data: { active: true },
    });
    expect(await rows(ctx, place.id)).toHaveLength(1);
    expect(await react(ctx, place.id, "💯")).toMatchObject({ success: true });
    expect(await rows(ctx, place.id)).toHaveLength(2);
    expect(await react(ctx, place.id)).toEqual({
      success: true,
      data: { active: false },
    });
    expect((await rows(ctx, place.id)).map((r) => r.emoji)).toEqual(["💯"]);
  });

  it("stores a salted hash, never the address, and tells two addresses apart", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Reaksi Dua IP");
    sent.set("x-forwarded-for", "203.0.113.7");
    await react(ctx, place.id);
    sent.set("x-forwarded-for", "198.51.100.20");
    await react(ctx, place.id);
    const stored = await rows(ctx, place.id);
    expect(stored).toHaveLength(2);
    expect(stored[0].ipHash).not.toBe(stored[1].ipHash);
    expect(stored[0].ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain("203.0.113.7");
  });

  it("ignores an address the visitor put first in X-Forwarded-For", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Reaksi Palsu");
    sent.set("x-forwarded-for", "192.0.2.1, 203.0.113.7");
    await react(ctx, place.id);
    sent.set("x-forwarded-for", "192.0.2.99, 203.0.113.7");
    expect(await react(ctx, place.id)).toEqual({
      success: true,
      data: { active: false },
    });
    expect(await rows(ctx, place.id)).toHaveLength(0);
  });

  it("uses a different hash when the salt changes", async () => {
    sent.set("x-forwarded-for", "203.0.113.7");
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Reaksi Garam");
    await react(ctx, place.id);
    vi.stubEnv("IP_HASH_SALT", "another-secret-salt-value");
    const salted = await load();
    // The salted module sees the same database, so a second reaction is a new visitor to it.
    await react(salted, place.id);
    const stored = await rows(salted, place.id);
    expect(new Set(stored.map((r) => r.ipHash)).size).toBe(2);
  });

  it("dedupes a signed-in person by account, wherever they connect from", async () => {
    signIn(ayu);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Reaksi Akun");
    sent.set("x-forwarded-for", "203.0.113.7");
    await react(ctx, place.id);
    sent.set("x-forwarded-for", "198.51.100.20");
    expect(await react(ctx, place.id)).toMatchObject({
      data: { active: false },
    });
    expect(await rows(ctx, place.id)).toHaveLength(0);
    await react(ctx, place.id);
    expect((await rows(ctx, place.id))[0].userId).toBe(ayu.id);
  });

  it("rejects an emoji outside the set", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Reaksi Salah");
    expect(await react(ctx, place.id, "🚀")).toMatchObject({ success: false });
    expect(await rows(ctx, place.id)).toHaveLength(0);
  });
});

// The goal: signed-in people tag a place, one per person per tag.
describe("toggleTag", () => {
  const tagRows = (ctx: Ctx, placeId: string) =>
    ctx.db
      .select()
      .from(ctx.schema.placeTags)
      .where(eq(ctx.schema.placeTags.placeId, placeId));

  it("sends a signed-out person to sign in", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Tag Keluar");
    await expect(
      ctx.tags.toggleTag({ placeId: place.id, tag: "quiet" }),
    ).rejects.toMatchObject({ digest: expect.stringMatching(signedOut) });
  });

  it("adds a tag once per person, counts several people, and removes it on the next press", async () => {
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Tag Dua");
    signIn(ayu);
    await ctx.tags.toggleTag({ placeId: place.id, tag: "quiet" });
    signIn(komang);
    await ctx.tags.toggleTag({ placeId: place.id, tag: "quiet" });
    expect(await tagRows(ctx, place.id)).toHaveLength(2);
    await ctx.tags.toggleTag({ placeId: place.id, tag: "quiet" });
    const left = await tagRows(ctx, place.id);
    expect(left.map((r) => r.userId)).toEqual([ayu.id]);
  });

  it("rejects a tag that is not in the list", async () => {
    signIn(ayu);
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Tag Salah");
    expect(
      await ctx.tags.toggleTag({ placeId: place.id, tag: "halal" }),
    ).toMatchObject({ success: false });
    expect(await tagRows(ctx, place.id)).toHaveLength(0);
  });
});

// The goal: helpful marks need sign-in, never on your own review, one per person.
describe("toggleReviewVote", () => {
  async function reviewed(ctx: Ctx, name: string) {
    const place = await freshPlace(ctx, name);
    const [review] = await ctx.db
      .insert(ctx.schema.reviews)
      .values({ placeId: place.id, userId: ayu.id, rating: 4 })
      .returning();
    return review;
  }
  const votes = (ctx: Ctx, reviewId: string) =>
    ctx.db
      .select()
      .from(ctx.schema.reviewVotes)
      .where(eq(ctx.schema.reviewVotes.reviewId, reviewId));

  it("sends a signed-out person to sign in", async () => {
    const ctx = await load();
    const review = await reviewed(ctx, "Warung Vote Keluar");
    await expect(ctx.votes.toggleReviewVote(review.id)).rejects.toMatchObject({
      digest: expect.stringMatching(signedOut),
    });
  });

  it("refuses a vote on your own review", async () => {
    signIn(ayu);
    const ctx = await load();
    const review = await reviewed(ctx, "Warung Vote Sendiri");
    expect(await ctx.votes.toggleReviewVote(review.id)).toMatchObject({
      success: false,
    });
    expect(await votes(ctx, review.id)).toHaveLength(0);
  });

  it("counts one vote per person and takes it back on the second press", async () => {
    const ctx = await load();
    const review = await reviewed(ctx, "Warung Vote Dua");
    signIn(komang);
    expect(await ctx.votes.toggleReviewVote(review.id)).toEqual({
      success: true,
      data: { active: true },
    });
    signIn(wayan);
    await ctx.votes.toggleReviewVote(review.id);
    expect(await votes(ctx, review.id)).toHaveLength(2);
    signIn(komang);
    await ctx.votes.toggleReviewVote(review.id);
    expect((await votes(ctx, review.id)).map((v) => v.userId)).toEqual([
      wayan.id,
    ]);
  });

  it("refuses a review that does not exist", async () => {
    signIn(komang);
    const ctx = await load();
    expect(
      await ctx.votes.toggleReviewVote("00000000-0000-4000-8000-000000000000"),
    ).toMatchObject({ success: false });
  });
});

// Growth plan: review_added is sent from the server, once per saved review.
describe("review_added", () => {
  it("goes to PostHog with the place after a review is saved, but not when the review is refused as a second one", async () => {
    signIn(komang);
    const posthog = vi.fn(async (..._args: unknown[]) => new Response("{}"));
    vi.stubGlobal("fetch", posthog);
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    const ctx = await load();
    const place = await freshPlace(ctx, "Warung Dihitung");
    await ctx.reviews.submitReview({ placeId: place.id, rating: 5 });
    await ctx.reviews.submitReview({ placeId: place.id, rating: 4 });
    const bodies = posthog.mock.calls.map(([, init]) =>
      JSON.parse(String((init as RequestInit).body)),
    );
    expect(bodies).toEqual([
      expect.objectContaining({
        event: "review_added",
        distinct_id: expect.not.stringContaining(komang.id),
        properties: { place_id: place.id, $process_person_profile: false },
      }),
    ]);
  });
});
