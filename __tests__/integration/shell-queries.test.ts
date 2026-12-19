import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { flags, places, reviews } from "@/lib/db/schema";
import { buildSeed } from "@/lib/db/seed";
import { getAdminStats } from "@/lib/queries/admin";
import { countActivePlaces } from "@/lib/queries/places";

const seed = buildSeed();

describe("home and admin counts on the seeded local database", () => {
  it("counts the seeded places, reviews and users with no open reports", async () => {
    expect(await countActivePlaces()).toBe(seed.places.length);
    expect(await getAdminStats()).toEqual({
      places: seed.places.length,
      reviews: seed.reviews.length,
      users: seed.users.length,
      reports: 0,
    });
  });

  it("leaves removed places out, counts flagged ones for admins only, and counts open reports", async () => {
    const [removed, flagged] = seed.places;
    await db
      .update(places)
      .set({ status: "removed" })
      .where(eq(places.id, removed.id));
    await db
      .update(places)
      .set({ status: "flagged" })
      .where(eq(places.id, flagged.id));
    const review = seed.reviews.find((r) => r.placeId === flagged.id);
    if (!review) throw new Error("The seed gives every place reviews");
    await db
      .update(reviews)
      .set({ status: "removed" })
      .where(eq(reviews.id, review.id));
    await db.insert(flags).values([
      { targetType: "place", targetId: flagged.id, reason: "Sudah tutup" },
      {
        targetType: "review",
        targetId: review.id,
        reason: "Spam",
        resolved: true,
      },
    ]);

    expect(await countActivePlaces()).toBe(seed.places.length - 2);
    expect(await getAdminStats()).toMatchObject({
      places: seed.places.length - 1,
      reviews: seed.reviews.length - 1,
      reports: 1,
    });
  });
});
