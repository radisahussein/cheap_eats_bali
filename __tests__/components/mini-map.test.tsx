// @vitest-environment jsdom
import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MiniMap } from "@/components/place/mini-map";
import { renderWithIntl } from "./render";

// The speed round: the place page's small map loads Leaflet and its tiles only when it nears the screen.
const observers: { callback: IntersectionObserverCallback }[] = [];

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(public callback: IntersectionObserverCallback) {
        observers.push(this);
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function scrollNear(isIntersecting: boolean) {
  act(() => {
    for (const { callback } of observers) {
      callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    }
  });
}

// Warung Nasi Ayam Bu Komang's spot in Denpasar from the sample data, with the default tiles.
function renderMiniMap() {
  renderWithIntl(
    <MiniMap
      points={[
        { lat: -8.6705, lng: 115.2126, priceRange: "<20k", label: "< 20k" },
      ]}
      tileUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      attribution="&copy; OpenStreetMap contributors"
      className="h-40"
    />,
  );
  return screen.getByRole("figure", {
    name: "Map showing where this place is",
  });
}

describe("MiniMap", () => {
  it("draws no map while it is far from the screen", async () => {
    const figure = renderMiniMap();
    scrollNear(false);
    // Once the map's code has arrived, a map that was going to draw has drawn.
    await act(() => import("@/components/place/mini-map-canvas"));
    expect(figure.querySelector(".leaflet-container")).toBeNull();
    expect(figure.querySelector("img")).toBeNull();
  });

  it("draws the map with its attribution once it nears the screen", async () => {
    const figure = renderMiniMap();
    scrollNear(true);
    expect(
      await within(figure).findByRole("link", { name: "Leaflet" }),
    ).toBeTruthy();
  });

  // An area page's price chip can keep no place at all; reading the first of no points threw and showed the error page.
  it("draws nothing, and does not throw, when it has no places to show", async () => {
    renderWithIntl(
      <MiniMap
        points={[]}
        tileUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
        className="h-40"
      />,
    );
    scrollNear(true);
    await act(() => import("@/components/place/mini-map-canvas"));
    expect(document.querySelector(".leaflet-container")).toBeNull();
  });
});
