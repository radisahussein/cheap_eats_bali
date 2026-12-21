// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Analytics } from "@/components/analytics";

const init = vi.fn();
const register = vi.fn();
const capture = vi.fn();
vi.mock("posthog-js", () => ({ default: { init, register, capture } }));

afterEach(() => {
  cleanup();
});

// Growth plan: PostHog in cookieless "always" mode, so the site needs no consent banner.
describe("Analytics", () => {
  it("starts PostHog cookieless with the configured key and host, and sends the context with every event", async () => {
    const { track } = await import("@/lib/analytics-events");
    render(
      <Analytics
        apiKey="phc_test"
        apiHost="https://eu.i.posthog.com"
        context={{ region: "bali", "$feature/home-view": "list" }}
      />,
    );
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));
    expect(init).toHaveBeenCalledWith(
      "phc_test",
      expect.objectContaining({
        api_host: "https://eu.i.posthog.com",
        cookieless_mode: "always",
        autocapture: false,
      }),
    );
    expect(register).toHaveBeenCalledWith({
      region: "bali",
      "$feature/home-view": "list",
    });

    track("directions_tapped", { place_id: "p1", area: "Ubud", from: "map" });
    await waitFor(() =>
      expect(capture).toHaveBeenCalledWith("directions_tapped", {
        place_id: "p1",
        area: "Ubud",
        from: "map",
      }),
    );
  });
});
