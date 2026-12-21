/** Six-week targets of the growth plan (CHEB-3): the numbers the weekly readout is judged against. */
export const SPRINT_WEEKS = 6;
export const TARGETS = {
  visits: 3000,
  placeOpens: 1200,
  directions: 450,
  signups: 90,
  contributors: 45,
} as const;
export type Stage = keyof typeof TARGETS;
export type Counts = Record<Stage, number>;

const Z_ALPHA = 1.959964; // two-sided 95% confidence
const Z_POWER = 0.841621; // 80% power

/** Visitors needed in each version to tell rate p1 from rate p2 (two-proportion test). */
export function sampleSizePerArm(p1: number, p2: number) {
  const variance = p1 * (1 - p1) + p2 * (1 - p2);
  return Math.ceil(((Z_ALPHA + Z_POWER) ** 2 * variance) / (p1 - p2) ** 2);
}

export type Arm = { n: number; hits: number };
export type TestReading =
  | { verdict: "wait"; needPerArm: number; have: number }
  | { verdict: "no-difference" | "a-wins" | "b-wins"; p: number };

/**
 * A site test is read once, when each version has seen the size the plan set; reading earlier and stopping on a
 * lucky gap inflates false wins, so before that size the answer is always "wait".
 */
export function readTest(a: Arm, b: Arm, needPerArm: number): TestReading {
  const have = Math.min(a.n, b.n);
  if (have < needPerArm) return { verdict: "wait", needPerArm, have };
  const pa = a.hits / a.n;
  const pb = b.hits / b.n;
  const pooled = (a.hits + b.hits) / (a.n + b.n);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / a.n + 1 / b.n));
  const z = se === 0 ? 0 : (pb - pa) / se;
  const p = 2 * (1 - normalCdf(Math.abs(z)));
  if (p >= 0.05) return { verdict: "no-difference", p };
  return { verdict: pb > pa ? "b-wins" : "a-wins", p };
}

/** Abramowitz and Stegun 7.1.26, accurate to about 1e-7. */
function normalCdf(x: number) {
  const t = 1 / (1 + 0.3275911 * (Math.abs(x) / Math.SQRT2));
  const poly =
    t *
    (0.254829592 +
      t *
        (-0.284496736 +
          t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 + erf / 2 : 0.5 - erf / 2;
}

/** Each stage as a share of the one before it, and the running total against its six-week target. */
export function funnel(weeks: Counts[]) {
  const total = (stage: Stage) => weeks.reduce((sum, w) => sum + w[stage], 0);
  const order: Stage[] = [
    "visits",
    "placeOpens",
    "directions",
    "signups",
    "contributors",
  ];
  return order.map((stage, i) => ({
    stage,
    total: total(stage),
    target: TARGETS[stage],
    onPace: total(stage) >= (TARGETS[stage] * weeks.length) / SPRINT_WEEKS,
    rateOfPrevious:
      i === 0 || total(order[i - 1]) === 0
        ? null
        : total(stage) / total(order[i - 1]),
  }));
}
