// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Analytics } from "@/components/analytics";
import { TrackOnMount } from "@/components/track-on-mount";

const capture = vi.fn();
vi.mock("posthog-js", () => ({
  default: { init: vi.fn(), register: vi.fn(), capture },
}));

afterEach(cleanup);

// A page opened directly runs the page's effects before the layout's Analytics starts PostHog; those events must survive.
describe("an event tracked before PostHog has started", () => {
  it("is sent once PostHog starts, when the page's component mounts first", async () => {
    render(
      <>
        <TrackOnMount
          event="area_page_viewed"
          props={{ area: "Ubud", language: "id" }}
        />
        <Analytics
          apiKey="phc_test"
          apiHost="https://us.i.posthog.com"
          context={{}}
        />
      </>,
    );
    await waitFor(() =>
      expect(capture).toHaveBeenCalledWith("area_page_viewed", {
        area: "Ubud",
        language: "id",
      }),
    );
    expect(capture).toHaveBeenCalledTimes(1);
  });
});
