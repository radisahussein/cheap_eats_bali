// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { clusterDiameter, clusterHtml, pinHtml } from "@/lib/map/markers";

/** Renders marker HTML the way Leaflet's divIcon does, so tests read the DOM, not the string. */
function render(html: string) {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host.firstElementChild as HTMLElement;
}

// Design direction: pins show the price tier as text, filled for cheap tiers and outlined
// for pricier ones, with the selected pin marked so CSS can turn it red.
describe("pinHtml", () => {
  it("fills the two cheaper tiers and outlines the pricier ones", () => {
    expect(
      render(pinHtml({ label: "<20K", priceRange: "<20k", state: "idle" }))
        .dataset.tier,
    ).toBe("cheap");
    expect(
      render(pinHtml({ label: "20–50K", priceRange: "20-50k", state: "idle" }))
        .dataset.tier,
    ).toBe("cheap");
    expect(
      render(
        pinHtml({ label: "50–100K", priceRange: "50-100k", state: "idle" }),
      ).dataset.tier,
    ).toBe("pricey");
    expect(
      render(pinHtml({ label: "100K+", priceRange: ">100k", state: "idle" }))
        .dataset.tier,
    ).toBe("pricey");
  });

  it("shows the label as text, so the < in <20K is never read as markup", () => {
    const pin = render(
      pinHtml({ label: "<20rb", priceRange: "<20k", state: "selected" }),
    );
    expect(pin.textContent).toBe("<20rb");
    expect(pin.children).toHaveLength(0);
    expect(pin.dataset.state).toBe("selected");
  });

  it("hides its text from screen readers; the marker carries the full name", () => {
    expect(
      render(pinHtml({ label: "<20K", priceRange: "<20k", state: "idle" }))
        .ariaHidden,
    ).toBe("true");
  });
});

describe("clusters", () => {
  it("grow at 10 and at 50 places", () => {
    expect([2, 9, 10, 49, 50, 1200].map(clusterDiameter)).toEqual([
      36, 36, 44, 44, 52, 52,
    ]);
  });

  it("show the count label they are given and size the circle", () => {
    const cluster = render(clusterHtml(1200, "1.2K"));
    expect(cluster.textContent).toBe("1.2K");
    expect(cluster.style.getPropertyValue("--size")).toBe("52px");
  });
});
