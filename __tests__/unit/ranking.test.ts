import { describe, expect, it } from "vitest";
import { RANKING_PRIOR_MEAN } from "@/lib/constants";
import { computeScore as scoreFromTotals } from "@/lib/ranking";

const many = (rating: number, count: number) =>
  Array.from({ length: count }, () => rating);
const computeScore = (ratings: number[]) =>
  scoreFromTotals(
    ratings.reduce((sum, rating) => sum + rating, 0),
    ratings.length,
  );

describe("computeScore", () => {
  it("gives a place with no reviews the prior mean", () => {
    expect(computeScore([])).toBe(RANKING_PRIOR_MEAN);
  });

  it("ranks forty reviews averaging 4.8 above a single 5-star review", () => {
    const fortyGood = [...many(5, 32), ...many(4, 8)];
    expect(fortyGood.reduce((a, b) => a + b) / 40).toBe(4.8);
    expect(computeScore(fortyGood)).toBeGreaterThan(computeScore([5]));
  });

  it("moves toward the true average as reviews accumulate", () => {
    expect(computeScore(many(5, 3))).toBeLessThan(computeScore(many(5, 30)));
    expect(computeScore(many(5, 300))).toBeCloseTo(5, 1);
  });

  it("lets a low rating pull a place below an unreviewed one", () => {
    expect(computeScore([2])).toBeLessThan(computeScore([]));
  });

  it("stays on the 1 to 5 star scale", () => {
    for (const ratings of [many(1, 500), many(5, 500), [1, 5, 3]]) {
      const score = computeScore(ratings);
      expect(score).toBeGreaterThanOrEqual(1);
      expect(score).toBeLessThanOrEqual(5);
    }
  });
});
