import { describe, expect, it } from "vitest";
import {
  cameFromPath,
  placePageSource,
  recordPath,
} from "@/lib/analytics-events";
import { changedFilters, NO_FILTERS } from "@/lib/validations/place-filters";

const ORIGIN = "https://cheapeats.example";

// Growth plan: place_opened says where the visit came from: map, list, area page, share, QR or direct.
describe("placePageSource", () => {
  it("reads a share or QR tag from the link before anything else", () => {
    expect(placePageSource("?utm_source=share", "/en/map")).toBe("share");
    expect(placePageSource("?utm_source=qr&utm_campaign=warung", null)).toBe(
      "qr",
    );
  });

  it("calls a visit from another site, or from nowhere, direct", () => {
    expect(placePageSource("", null)).toBe("direct");
    expect(placePageSource("", "/en/privacy")).toBe("direct");
  });

  it("calls a visit from an area page an area page visit", () => {
    expect(placePageSource("", "/id/areas/canggu")).toBe("area_page");
  });

  it("counts nothing for a visit from the map, where the map or list already counted the open", () => {
    expect(placePageSource("", "/en/map")).toBeNull();
    expect(placePageSource("", "/id/map/")).toBeNull();
    expect(placePageSource("", "/en")).toBe("direct");
  });
});

// In-app navigation never updates document.referrer, so the layout records each page it leaves behind.
describe("cameFromPath", () => {
  it("uses the referrer's path on a page opened directly from this site, and none for another site", () => {
    expect(cameFromPath(`${ORIGIN}/id/areas/canggu?price=lt20k`, ORIGIN)).toBe(
      "/id/areas/canggu",
    );
    expect(cameFromPath("https://www.google.com/", ORIGIN)).toBeNull();
    expect(cameFromPath("", ORIGIN)).toBeNull();
  });

  it("prefers the last page the layout recorded over a stale referrer", () => {
    recordPath("/en/areas/ubud");
    expect(cameFromPath("https://www.google.com/", ORIGIN)).toBe(
      "/en/areas/ubud",
    );
  });
});

describe("changedFilters", () => {
  it("names the filters that differ, and ignores the search text", () => {
    const next = { ...NO_FILTERS, q: "sate", price: ["<20k" as const] };
    expect(changedFilters(NO_FILTERS, next)).toEqual(["price"]);
    expect(
      changedFilters(next, { ...next, area: "Ubud", tags: ["quiet"] }),
    ).toEqual(["tags", "area"]);
    expect(changedFilters(next, next)).toEqual([]);
  });
});
