import { describe, expect, it } from "vitest";
import { addressSearchUrl, parseAddressResults } from "@/lib/geocode";
import rayaUbud from "../fixtures/nominatim-jalan-raya-ubud.json";
import pasarBadung from "../fixtures/nominatim-pasar-badung.json";

// The fixtures are real answers from OpenStreetMap's Nominatim (data © OpenStreetMap contributors, ODbL).
// The spec: the submit step lets people search an address instead of dropping the pin by hand.
describe("addressSearchUrl", () => {
  it("asks for at most five results inside Bali, in the visitor's language", () => {
    const url = new URL(
      addressSearchUrl(
        "https://nominatim.openstreetmap.org/search",
        "Pasar Badung",
        "id",
      ),
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "Pasar Badung",
      format: "jsonv2",
      limit: "5",
      countrycodes: "id",
      viewbox: "114.42,-8.05,115.72,-8.85",
      bounded: "1",
      "accept-language": "id",
    });
  });

  it("keeps a provider's own query parameters, such as a key", () => {
    const url = new URL(
      addressSearchUrl("https://geo.example/v1/search?key=abc", "Ubud", "en"),
    );
    expect(url.searchParams.get("key")).toBe("abc");
    expect(url.searchParams.get("q")).toBe("Ubud");
  });
});

describe("parseAddressResults", () => {
  it("names each result and tells same-named streets apart by where they are", () => {
    expect(parseAddressResults(rayaUbud)).toEqual([
      {
        name: "Jalan Raya Ubud",
        detail: "Ubud, Petulu, Ubud, Gianyar, Bali, 80571",
        lat: -8.5088939,
        lng: 115.2681703,
      },
      {
        name: "Jalan Raya Ubud",
        detail: "Ubud, Gianyar, Bali, 80571",
        lat: -8.5057908,
        lng: 115.2599366,
      },
      {
        name: "Jalan Raya Ubud",
        detail: "Penestanan, Sayan, Ubud, Gianyar, Bali, 80571",
        lat: -8.5046941,
        lng: 115.2539781,
      },
    ]);
  });

  it("leaves out a result outside Bali", () => {
    const banyuwangi = {
      ...pasarBadung[0],
      name: "Pasar Banyuwangi",
      display_name: "Pasar Banyuwangi, Banyuwangi, Jawa Timur, Indonesia",
      lat: "-8.2192",
      lon: "114.3691",
    };
    expect(
      parseAddressResults([banyuwangi, ...pasarBadung]).map((r) => r.name),
    ).toEqual(["Pasar Badung"]);
  });

  it("refuses an answer that is not a list of places", () => {
    expect(() => parseAddressResults({ error: "Rate limited" })).toThrow();
  });
});
