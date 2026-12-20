import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { placeImages, places, reviews, reviewVotes } from "@/lib/db/schema";
import { buildSeed } from "@/lib/db/seed";
import { getPlaceDetail } from "@/lib/queries/place-detail";

const seed = buildSeed();
const pepes = seed.places.find((p) => p.name === "Warung Pepes Mbok Rai");
if (!pepes) throw new Error("The seed has Warung Pepes Mbok Rai");
const pepesReviews = seed.reviews.filter((r) => r.placeId === pepes.id);

// The place page shows one place with its submitter, photos, tags by count and reviews by upvotes.
describe("getPlaceDetail on the seeded local database", () => {
  it("returns the place with its submitter, rating, review count and tags most-used first", async () => {
    const place = await getPlaceDetail(pepes.id);
    expect(place).toMatchObject({
      name: "Warung Pepes Mbok Rai",
      area: "Sanur",
      status: "active",
      reviewCount: pepesReviews.length,
      photos: [],
    });
    expect(place?.submitter?.username).toMatch(/_demo$/);
    expect(place?.rating).toBeCloseTo(
      pepesReviews.reduce((sum, r) => sum + r.rating, 0) / pepesReviews.length,
    );
    const counts = place?.tags.map((t) => t.count) ?? [];
    expect(counts.length).toBeGreaterThan(1);
    expect(counts).toEqual(counts.toSorted((a, b) => b - a));
  });

  it("sorts reviews by upvotes, then newest, and hides the name of an anonymous review", async () => {
    const [first, second] = pepesReviews;
    const voters = seed.users.filter((u) => u.role === "user").slice(0, 2);
    await db
      .insert(reviewVotes)
      .values(voters.map((u) => ({ reviewId: second.id, userId: u.id })));
    await db
      .update(reviews)
      .set({ isAnonymous: true })
      .where(eq(reviews.id, first.id));
    await db.insert(placeImages).values({
      placeId: pepes.id,
      reviewId: second.id,
      cloudinaryId: "cheap-eats/places/review",
      url: "https://res.cloudinary.com/demo/review.jpg",
    });

    const place = await getPlaceDetail(pepes.id);
    expect(place?.reviews[0]).toMatchObject({
      id: second.id,
      helpful: 2,
      photos: ["https://res.cloudinary.com/demo/review.jpg"],
    });
    const rest = place?.reviews.slice(1) ?? [];
    expect(rest.map((r) => r.helpful)).toEqual(rest.map(() => 0));
    expect(rest.map((r) => r.createdAt.getTime())).toEqual(
      rest.map((r) => r.createdAt.getTime()).toSorted((a, b) => b - a),
    );
    expect(place?.reviews.find((r) => r.id === first.id)?.author).toBeNull();
    // A review photo belongs under its review, not in the place's photo strip.
    expect(place?.photos).toEqual([]);
  });

  it("returns place photos in upload order", async () => {
    await db.insert(placeImages).values([
      {
        placeId: pepes.id,
        cloudinaryId: "cheap-eats/places/a",
        url: "https://res.cloudinary.com/demo/a.jpg",
      },
    ]);
    const place = await getPlaceDetail(pepes.id);
    expect(place?.photos.map((p) => p.url)).toEqual([
      "https://res.cloudinary.com/demo/a.jpg",
    ]);
  });

  it("returns a flagged place, but nothing for a removed or unknown one", async () => {
    const [flagged, removed] = seed.places.filter((p) => p.id !== pepes.id);
    await db
      .update(places)
      .set({ status: "flagged" })
      .where(eq(places.id, flagged.id));
    await db
      .update(places)
      .set({ status: "removed" })
      .where(eq(places.id, removed.id));
    expect((await getPlaceDetail(flagged.id))?.status).toBe("flagged");
    expect(await getPlaceDetail(removed.id)).toBeNull();
    expect(
      await getPlaceDetail("00000000-0000-4000-8000-000000000000"),
    ).toBeNull();
  });
});
