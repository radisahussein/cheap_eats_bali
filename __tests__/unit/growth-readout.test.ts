import { describe, expect, it } from "vitest";
import { funnel, readTest, sampleSizePerArm } from "@/lib/growth-readout";

// Growth plan: the two site tests are sized to 1,756 phone visits (25% vs 31%) and 1,176 place visits (2% vs 5%).
describe("sampleSizePerArm", () => {
  it("matches the plan's size for the phone map page test", () => {
    expect(sampleSizePerArm(0.25, 0.31) * 2).toBeGreaterThanOrEqual(1750);
    expect(sampleSizePerArm(0.25, 0.31) * 2).toBeLessThanOrEqual(1760);
  });
  it("matches the plan's size for the share test", () => {
    expect(sampleSizePerArm(0.02, 0.05) * 2).toBeGreaterThanOrEqual(1160);
    expect(sampleSizePerArm(0.02, 0.05) * 2).toBeLessThanOrEqual(1180);
  });
});

describe("readTest", () => {
  it("refuses to call a winner before each version reaches its size", () => {
    const r = readTest({ n: 300, hits: 60 }, { n: 300, hits: 150 }, 878);
    expect(r).toEqual({ verdict: "wait", needPerArm: 878, have: 300 });
  });
  it("calls a clear gap at full size", () => {
    const r = readTest({ n: 900, hits: 225 }, { n: 900, hits: 279 }, 878);
    expect(r.verdict).toBe("b-wins");
  });
  it("says no difference for a gap inside the noise", () => {
    const r = readTest({ n: 900, hits: 225 }, { n: 900, hits: 230 }, 878);
    expect(r.verdict).toBe("no-difference");
  });
  it("names the current version when it is ahead", () => {
    const r = readTest({ n: 900, hits: 279 }, { n: 900, hits: 225 }, 878);
    expect(r.verdict).toBe("a-wins");
  });
});

describe("funnel", () => {
  const week = {
    visits: 500,
    placeOpens: 200,
    directions: 75,
    signups: 15,
    contributors: 7,
  };
  it("totals weeks and shows each stage as a share of the one before", () => {
    const rows = funnel([week, week]);
    expect(rows[1]).toMatchObject({
      total: 400,
      rateOfPrevious: 0.4,
      onPace: true,
    });
    expect(rows[2].rateOfPrevious).toBeCloseTo(0.375);
  });
  it("marks a stage behind its straight-line pace", () => {
    const rows = funnel([{ ...week, directions: 10 }]);
    expect(rows[2].onPace).toBe(false);
  });
});
