import { count, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  placeReactions,
  places,
  placeTags,
  reviews,
  users,
} from "@/lib/db/schema";
import { buildSeed, seed } from "@/lib/db/seed";

const sample = buildSeed();

describe("local database", () => {
  it("starts with the migrations applied and the sample data loaded", async () => {
    expect(await db.$count(places)).toBe(sample.places.length);
    expect(await db.$count(reviews)).toBe(sample.reviews.length);
    expect(await db.$count(users)).toBe(sample.users.length);
  });

  it("returns ratings as numbers", async () => {
    const [review] = await db
      .select({ rating: reviews.rating })
      .from(reviews)
      .limit(1);
    expect(typeof review.rating).toBe("number");
  });

  it("can seed again without duplicating anything", async () => {
    await seed(db);
    const [{ total }] = await db
      .select({ total: count() })
      .from(placeReactions);
    expect(total).toBe(sample.reactions.length);
    expect(await db.$count(places)).toBe(sample.places.length);
  });

  it("refuses a second review by the same person for the same place", async () => {
    const [first] = sample.reviews;
    await expect(
      db
        .insert(reviews)
        .values({ placeId: first.placeId, userId: first.userId, rating: 3 }),
    ).rejects.toThrow();
  });

  it("refuses ratings outside 1 to 5", async () => {
    const [place] = sample.places;
    await expect(
      db.insert(reviews).values({ placeId: place.id, rating: 0 }),
    ).rejects.toThrow();
    await expect(
      db.insert(reviews).values({ placeId: place.id, rating: 6 }),
    ).rejects.toThrow();
  });

  it("keeps a deleted user's places and reviews but drops their tags", async () => {
    const [user] = await db
      .insert(users)
      .values({ clerkId: "user_leaving", username: "leaving" })
      .returning();
    const [place] = await db
      .insert(places)
      .values({
        ...sample.places[0],
        id: undefined,
        slug: "deleted-user-place",
        submittedBy: user.id,
      })
      .returning();
    await db
      .insert(reviews)
      .values({ placeId: place.id, userId: user.id, rating: 4 });
    await db
      .insert(placeTags)
      .values({ placeId: place.id, userId: user.id, tag: "quiet" });

    await db.delete(users).where(eq(users.id, user.id));

    const [kept] = await db
      .select()
      .from(places)
      .where(eq(places.id, place.id));
    expect(kept.submittedBy).toBeNull();
    const [review] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.placeId, place.id));
    expect(review.userId).toBeNull();
    expect(await db.$count(placeTags, eq(placeTags.placeId, place.id))).toBe(0);
  });
});
