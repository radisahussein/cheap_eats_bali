import { describe, expect, it } from "vitest";
import {
  NO_FILTERS,
  type PlaceFilters,
  parsePlaceFilters,
  placeFiltersToSearch,
} from "@/lib/validations/place-filters";

// The map keeps its search and filters in the address, so a filtered view can be shared.
describe("parsePlaceFilters", () => {
  it("reads every filter from a shared link", () => {
    const filters = parsePlaceFilters({
      q: "  babi guling ",
      price: "lt20k,20-50k",
      cat: "warung,street_food",
      area: "Ubud",
      min: "4.5",
      cuisine: "bali,babi",
      tag: "cash_only,open_late",
    });
    expect(filters).toEqual({
      q: "babi guling",
      price: ["<20k", "20-50k"],
      category: ["warung", "street_food"],
      area: "Ubud",
      minRating: 4.5,
      cuisine: ["bali", "babi"],
      tags: ["cash_only", "open_late"],
    });
  });

  it("opens an address with no filters as the whole map", () => {
    expect(parsePlaceFilters({})).toEqual(NO_FILTERS);
  });

  it("drops values it does not know, so an old or edited link still opens", () => {
    const filters = parsePlaceFilters({
      price: "lt20k,cheap,<20k",
      cat: "warung,bar",
      min: "2",
      cuisine: "bali,pizza",
      tag: "cash_only,'; drop table places",
      area: "   ",
    });
    expect(filters).toEqual({
      ...NO_FILTERS,
      price: ["<20k"],
      category: ["warung"],
      cuisine: ["bali"],
      tags: ["cash_only"],
    });
  });

  it("keeps each value once", () => {
    expect(parsePlaceFilters({ price: "gt100k,gt100k" }).price).toEqual([
      ">100k",
    ]);
  });

  it("uses the first value when a key is repeated", () => {
    expect(parsePlaceFilters({ area: ["Sanur", "Kuta"] }).area).toBe("Sanur");
  });

  it("ignores a search longer than 100 characters instead of failing the page", () => {
    expect(parsePlaceFilters({ q: "nasi ".repeat(30) }).q).toBe("");
  });

  it("reads URLSearchParams from the browser the same way", () => {
    const params = new URLSearchParams("price=50-100k&min=3&place=abc");
    expect(parsePlaceFilters(params)).toEqual({
      ...NO_FILTERS,
      price: ["50-100k"],
      minRating: 3,
    });
  });
});

describe("placeFiltersToSearch", () => {
  it("writes short, readable addresses with the price tiers as lt20k and gt100k", () => {
    const filters: PlaceFilters = {
      ...NO_FILTERS,
      q: "nasi campur",
      price: ["<20k", ">100k"],
      category: ["food_court"],
      minRating: 4,
    };
    expect(placeFiltersToSearch(filters)).toBe(
      "q=nasi+campur&price=lt20k,gt100k&cat=food_court&min=4",
    );
  });

  it("writes nothing when no filter is set", () => {
    expect(placeFiltersToSearch(NO_FILTERS)).toBe("");
  });

  it("round-trips every filter through the address", () => {
    const filters: PlaceFilters = {
      q: "kopi, susu & roti",
      price: ["20-50k"],
      category: ["cafe", "warung"],
      area: "Kuta Utara",
      minRating: 4.5,
      cuisine: ["jajanan"],
      tags: ["fast_wifi", "wfh_friendly"],
    };
    const search = placeFiltersToSearch(filters);
    expect(parsePlaceFilters(new URLSearchParams(search))).toEqual(filters);
  });
});
