import { RANKING_PRIOR_MEAN, RANKING_PRIOR_WEIGHT } from "./constants";

/** Bayesian average of star ratings: few reviews stay close to the prior mean. */
export function computeScore(ratingSum: number, reviewCount: number): number {
  return (
    (RANKING_PRIOR_WEIGHT * RANKING_PRIOR_MEAN + ratingSum) /
    (RANKING_PRIOR_WEIGHT + reviewCount)
  );
}
