import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return import("@/lib/server-analytics");
}

// Growth plan: signed_up, place_added and review_added are sent from the server and must never break a save.
describe("serverTrack", () => {
  it("does not let a failing PostHog stop the member's action", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const { serverTrack } = await load({ NEXT_PUBLIC_POSTHOG_KEY: "phc_test" });
    await expect(serverTrack("u1", "signed_up")).resolves.toBeUndefined();
  });

  it("sends nothing without a project key", async () => {
    const sent = vi.fn();
    vi.stubGlobal("fetch", sent);
    const { serverTrack } = await load({ NEXT_PUBLIC_POSTHOG_KEY: "" });
    await serverTrack("u1", "signed_up");
    expect(sent).not.toHaveBeenCalled();
  });
});
