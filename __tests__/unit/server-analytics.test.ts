import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.doUnmock("next/server");
  vi.resetModules();
});

async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return import("@/lib/server-analytics");
}

// Growth plan: signed_up, place_added and review_added are sent from the server and must never break or slow a save.
describe("serverTrack", () => {
  it("hands the send to after() and does not call PostHog while the request is still answering", async () => {
    const scheduled: Array<() => Promise<void>> = [];
    vi.doMock("next/server", () => ({
      after: (task: never) => scheduled.push(task),
    }));
    const sent = vi.fn(async () => new Response());
    vi.stubGlobal("fetch", sent);
    const { serverTrack } = await load({ NEXT_PUBLIC_POSTHOG_KEY: "phc_test" });
    serverTrack("u1", "signed_up");
    expect(sent).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
    await scheduled[0]();
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("does not let a failing PostHog stop the member's action", async () => {
    const scheduled: Array<() => Promise<void>> = [];
    vi.doMock("next/server", () => ({
      after: (task: never) => scheduled.push(task),
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const { serverTrack } = await load({ NEXT_PUBLIC_POSTHOG_KEY: "phc_test" });
    serverTrack("u1", "signed_up");
    await expect(scheduled[0]()).resolves.toBeUndefined();
  });

  it("sends nothing without a project key", async () => {
    const scheduled: unknown[] = [];
    vi.doMock("next/server", () => ({
      after: (task: never) => scheduled.push(task),
    }));
    const { serverTrack } = await load({ NEXT_PUBLIC_POSTHOG_KEY: "" });
    serverTrack("u1", "signed_up");
    expect(scheduled).toHaveLength(0);
  });
});
