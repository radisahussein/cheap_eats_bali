import { describe, expect, it, vi } from "vitest";

// Growth plan: two site tests, each splitting visitors with no cookie.
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
const { pickVariant } = await import("@/lib/experiments");

const visitors = Array.from(
  { length: 2000 },
  (_, i) => `10.0.${i % 250}.${i}:Mozilla/5.0 phone ${i}`,
);

describe("pickVariant", () => {
  it("shows everyone the current version while a test is off", () => {
    expect(
      visitors.every((v) => pickVariant("homeView", v, false) === "map"),
    ).toBe(true);
    expect(
      visitors.every((v) => pickVariant("shareButton", v, false) === "icon"),
    ).toBe(true);
  });

  it("keeps a visitor on the same version every time", () => {
    for (const v of visitors.slice(0, 50)) {
      expect(pickVariant("homeView", v, true)).toBe(
        pickVariant("homeView", v, true),
      );
    }
  });

  it("splits visitors close to half and half", () => {
    const list = visitors.filter(
      (v) => pickVariant("homeView", v, true) === "list",
    ).length;
    expect(list / visitors.length).toBeGreaterThan(0.45);
    expect(list / visitors.length).toBeLessThan(0.55);
  });

  it("splits the two tests independently, so one visitor is not in the same arm of both", () => {
    const both = visitors.filter(
      (v) =>
        pickVariant("homeView", v, true) === "list" &&
        pickVariant("shareButton", v, true) === "whatsapp",
    ).length;
    expect(both / visitors.length).toBeGreaterThan(0.2);
    expect(both / visitors.length).toBeLessThan(0.3);
  });
});

// Growth plan: a test's version travels as a $feature/<key> property, which PostHog's experiments read without a feature flag.
describe("runningExperiments", () => {
  it("names the version of each running test as a $feature property, and lists none while all are off", async () => {
    vi.resetModules();
    const off = await import("@/lib/experiments");
    expect(await off.runningExperiments()).toEqual({});

    vi.resetModules();
    vi.stubEnv("EXPERIMENT_SHARE_BUTTON", "on");
    const on = await import("@/lib/experiments");
    expect(Object.keys(await on.runningExperiments())).toEqual([
      "$feature/share-button",
    ]);
    vi.unstubAllEnvs();
  });
});
