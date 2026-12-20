import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTO_FLAG_THRESHOLD, DEMO_USER_COOKIE } from "@/lib/constants";
import { buildSeed } from "@/lib/db/seed";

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

const [ayu, komang, wayan, putu] = buildSeed().users.filter(
  (u) => u.role === "user",
);
const signedOut = /^NEXT_REDIRECT;.*;\/sign-in;/;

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
    flags: await import("@/lib/actions/flags"),
    list: await import("@/lib/queries/places"),
    filters: await import("@/lib/validations/place-filters"),
  };
}
type Ctx = Awaited<ReturnType<typeof load>>;

/** A place with no activity of its own, so counts in one test never depend on another. */
async function freshPlace({ db, schema }: Ctx, name: string) {
  const [place] = await db
    .insert(schema.places)
    .values({
      name,
      description: "Nasi campur dengan sambal matah, ramai saat makan siang.",
      lat: "-8.6481",
      lng: "115.1385",
      area: "Canggu",
      category: "warung",
      priceRange: "<20k",
      submittedBy: ayu.id,
    })
    .returning();
  return place;
}

const signIn = (user: { id: string }) => jar.set(DEMO_USER_COOKIE, user.id);

beforeEach(() => {
  jar.clear();
  sent.clear();
  vi.unstubAllEnvs();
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
    sent.set("x-forwarded-for", "203.0.113.7, 10.0.0.1");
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
