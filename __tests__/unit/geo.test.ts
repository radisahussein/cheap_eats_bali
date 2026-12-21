import { describe, expect, it } from "vitest";
import { buildSeed } from "@/lib/db/seed";
import {
  distanceKm,
  formatDistance,
  nearestArea,
  nearestFirst,
} from "@/lib/geo";

// Design direction: list rows and the preview show the distance once the visitor's location is known.
describe("distanceKm", () => {
  it("measures Lapangan Renon in Denpasar to Sanur beach as about 4.5 km", () => {
    const renon = { lat: -8.6726, lng: 115.2342 };
    const sanur = { lat: -8.6929, lng: 115.2697 };
    expect(distanceKm(renon, sanur)).toBeCloseTo(4.51, 2);
  });

  it("is zero for the same point", () => {
    const point = { lat: -8.5069, lng: 115.2625 };
    expect(distanceKm(point, point)).toBe(0);
  });
});

describe("formatDistance", () => {
  it("rounds to 10 m under a kilometre", () => {
    expect(formatDistance(0.347, "en")).toBe("350 m");
    expect(formatDistance(0.002, "id")).toBe("10 m");
  });

  it("reads 1 km, not 1,000 m, for a distance that rounds up to a kilometre", () => {
    expect(formatDistance(0.995, "en")).toBe("1 km");
    expect(formatDistance(0.999, "id")).toBe("1 km");
  });

  it("shows one decimal under 10 km, with the locale's decimal mark", () => {
    expect(formatDistance(1.24, "en")).toBe("1.2 km");
    expect(formatDistance(1.24, "id")).toBe("1,2 km");
  });

  it("shows whole kilometres from 10 km", () => {
    expect(formatDistance(23.6, "en")).toBe("24 km");
  });
});

// Design critique, Near me: while the visitor's location is known the list reads nearest first,
// and the map shows them with the nearest places.
describe("nearestFirst", () => {
  it("orders sample places from a spot in Canggu by how far they are", () => {
    const canggu = { lat: -8.6478, lng: 115.1385 };
    const places = [
      { name: "Pecel Lele Lampu Kuning", lat: -8.54, lng: 115.125 },
      { name: "Dapur Ikan Pantai Barat", lat: -8.682, lng: 115.164 },
      { name: "Kedai Kopi Sawah Pagi", lat: -8.647, lng: 115.146 },
      { name: "Warung Nasi Sambal Kebun", lat: -8.643, lng: 115.142 },
      { name: "Bakso Gerobak Pak Darto", lat: -8.636, lng: 115.15 },
    ];
    expect(nearestFirst(canggu, places).map((place) => place.name)).toEqual([
      "Warung Nasi Sambal Kebun",
      "Kedai Kopi Sawah Pagi",
      "Bakso Gerobak Pak Darto",
      "Dapur Ikan Pantai Barat",
      "Pecel Lele Lampu Kuning",
    ]);
  });
});

// Design critique: Add a place should preselect the area nearest the pin.
describe("nearestArea", () => {
  it("names each sample place's own area from its spot", () => {
    const places = buildSeed().places;
    expect(
      places.map((p) =>
        nearestArea({ lat: Number(p.lat), lng: Number(p.lng) }),
      ),
    ).toEqual(places.map((p) => p.area));
  });
});
