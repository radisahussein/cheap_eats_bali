// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Analytics } from "@/components/analytics";
import { PlaceOpenedOnMount, TrackOnMount } from "@/components/track-on-mount";

let pathname = "/en/map";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const capture = vi.fn();
vi.mock("posthog-js", () => ({
  default: { init: vi.fn(), register: vi.fn(), capture },
}));

afterEach(() => {
  cleanup();
  capture.mockClear();
});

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

// Growth plan: place_opened says "area_page" for a visit from an area page. Opening it with a link inside the site
// leaves document.referrer untouched, so the layout's record of the page just left has to say it.
describe("a place opened by in-app navigation", () => {
  it("counts as coming from the area page the visitor left, and a visit from the map counts nothing more", async () => {
    const layout = (
      <Analytics
        apiKey="phc_test"
        apiHost="https://us.i.posthog.com"
        context={{}}
      />
    );
    pathname = "/en/areas/ubud";
    const view = render(layout);
    await waitFor(() => expect(capture).not.toHaveBeenCalled());
    pathname = "/en/places/warung-ubud";
    view.rerender(
      <>
        <PlaceOpenedOnMount placeId="p1" area="Ubud" />
        {layout}
      </>,
    );
    await waitFor(() =>
      expect(capture).toHaveBeenCalledWith("place_opened", {
        place_id: "p1",
        area: "Ubud",
        from: "area_page",
      }),
    );
    view.unmount();

    capture.mockClear();
    pathname = "/en/map";
    const home = render(layout);
    pathname = "/en/places/warung-ubud";
    home.rerender(
      <>
        <PlaceOpenedOnMount placeId="p1" area="Ubud" />
        {layout}
      </>,
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(capture).not.toHaveBeenCalled();
  });
});
