import { describe, expect, it } from "vitest";
import { placePageSource } from "@/lib/analytics-events";
import { changedFilters, NO_FILTERS } from "@/lib/validations/place-filters";

const ORIGIN = "https://cheapeats.example";

// Growth plan: place_opened says where the visit came from: map, list, area page, share, QR or direct.
describe("placePageSource", () => {
  it("reads a share or QR tag from the link before anything else", () => {
    expect(placePageSource("?utm_source=share", `${ORIGIN}/en`, ORIGIN)).toBe(
      "share",
    );
    expect(
      placePageSource("?utm_source=qr&utm_campaign=warung", "", ORIGIN),
    ).toBe("qr");
  });

  it("calls a visit with no referrer, or from another site, direct", () => {
    expect(placePageSource("", "", ORIGIN)).toBe("direct");
    expect(placePageSource("", "https://www.google.com/", ORIGIN)).toBe(
      "direct",
    );
  });

  it("calls a visit from an area page an area page visit", () => {
    expect(
      placePageSource("", `${ORIGIN}/id/areas/canggu?price=lt20k`, ORIGIN),
    ).toBe("area_page");
  });

  it("counts nothing for a visit from the home page, where the map or list already counted the open", () => {
    expect(placePageSource("", `${ORIGIN}/en?place=abc`, ORIGIN)).toBeNull();
    expect(placePageSource("", `${ORIGIN}/id`, ORIGIN)).toBeNull();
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
