import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { buildSeed } from "@/lib/db/seed";
import { getProfile } from "@/lib/queries/profile";

const seed = buildSeed();
const ayu = seed.users.find((u) => u.username === "ayu_demo");
if (!ayu) throw new Error("The seed needs ayu_demo");

// The goal: a profile lists the person's places and reviews and the average rating they gave.
describe("getProfile", () => {
  it("lists the places a person added and the average of their reviews", async () => {
    const mine = seed.reviews.filter((r) => r.userId === ayu.id);
    const profile = await getProfile("ayu_demo");
    expect(profile?.places.map((p) => p.id).sort()).toEqual(
      seed.places
        .filter((p) => p.submittedBy === ayu.id)
        .map((p) => p.id)
        .sort(),
    );
    expect(profile?.reviews).toHaveLength(mine.length);
    expect(profile?.averageGiven).toBeCloseTo(
      mine.reduce((sum, r) => sum + r.rating, 0) / mine.length,
      10,
    );
    expect(profile?.reviews[0]).toMatchObject({
      author: { username: "ayu_demo" },
      place: { name: expect.any(String) },
    });
  });

  it("is null for a username nobody has", async () => {
    expect(await getProfile("nobody_here")).toBeNull();
  });

  it("leaves out anonymous and removed reviews, and the average follows what is listed", async () => {
    const [first, second, ...rest] = seed.reviews.filter(
      (r) => r.userId === ayu.id,
    );
    await db
      .update(reviews)
      .set({ isAnonymous: true })
      .where(eq(reviews.id, first.id));
    await db
      .update(reviews)
      .set({ status: "removed" })
      .where(eq(reviews.id, second.id));
    const profile = await getProfile("ayu_demo");
    expect(profile?.reviews.map((r) => r.id).sort()).toEqual(
      rest.map((r) => r.id).sort(),
    );
    expect(profile?.averageGiven).toBeCloseTo(
      rest.reduce((sum, r) => sum + r.rating, 0) / rest.length,
      10,
    );
  });

  // A member manages their own history, so their own view lists what they posted without their name.
  it("lists your own anonymous reviews to you, without your name on them", async () => {
    const anonymous = seed.reviews.filter((r) => r.userId === ayu.id)[2];
    await db
      .update(reviews)
      .set({ isAnonymous: true })
      .where(eq(reviews.id, anonymous.id));
    try {
      const own = await getProfile("ayu_demo", { own: true });
      expect(own?.reviews.find((r) => r.id === anonymous.id)).toMatchObject({
        author: null,
      });
      const shown = await getProfile("ayu_demo");
      expect(shown?.reviews.map((r) => r.id)).not.toContain(anonymous.id);
    } finally {
      await db
        .update(reviews)
        .set({ isAnonymous: false })
        .where(eq(reviews.id, anonymous.id));
    }
  });
});
