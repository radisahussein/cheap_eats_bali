import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { flags, places, reviews } from "@/lib/db/schema";
import { buildSeed } from "@/lib/db/seed";
import { getAdminPlaces, getAdminStats } from "@/lib/queries/admin";

const seed = buildSeed();

describe("admin counts on the seeded local database", () => {
  it("counts the seeded places, reviews and users with no open reports", async () => {
    expect(await getAdminStats()).toEqual({
      places: seed.places.length,
      removedPlaces: 0,
      reviews: seed.reviews.length,
      users: seed.users.length,
      reports: 0,
    });
  });

  it("counts removed places apart from the rest, counts flagged ones, and counts open reports", async () => {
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

    const stats = await getAdminStats();
    expect(stats).toMatchObject({
      places: seed.places.length - 1,
      removedPlaces: 1,
      reviews: seed.reviews.length - 1,
      reports: 1,
    });
    // The design critique: the stats line said 30 places while the Places tab, which lists removed ones too, said 31.
    expect(stats.places + stats.removedPlaces).toBe(
      (await getAdminPlaces()).length,
    );
  });
});
