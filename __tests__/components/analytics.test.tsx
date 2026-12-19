// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Analytics } from "@/components/analytics";

const init = vi.fn();
vi.mock("posthog-js", () => ({ default: { init } }));

afterEach(() => {
  cleanup();
  init.mockClear();
});

describe("Analytics", () => {
  it("starts PostHog with the configured key and host", async () => {
    render(<Analytics apiKey="phc_test" apiHost="https://eu.i.posthog.com" />);
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));
    expect(init).toHaveBeenCalledWith(
      "phc_test",
      expect.objectContaining({ api_host: "https://eu.i.posthog.com" }),
    );
  });

  it("does nothing without a key", async () => {
    render(<Analytics apiKey={undefined} apiHost="https://us.i.posthog.com" />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(init).not.toHaveBeenCalled();
  });
});
