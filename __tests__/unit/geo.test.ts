import { describe, expect, it } from "vitest";
import { distanceKm, formatDistance } from "@/lib/geo";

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

  it("shows one decimal under 10 km, with the locale's decimal mark", () => {
    expect(formatDistance(1.24, "en")).toBe("1.2 km");
    expect(formatDistance(1.24, "id")).toBe("1,2 km");
  });

  it("shows whole kilometres from 10 km", () => {
    expect(formatDistance(23.6, "en")).toBe("24 km");
  });
});
