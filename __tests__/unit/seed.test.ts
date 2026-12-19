import { describe, expect, it } from "vitest";
import { z } from "zod";
import { CATEGORIES, PRICE_RANGES } from "@/lib/constants";
import { buildSeed } from "@/lib/db/seed";
import { placeSchema } from "@/lib/validations/place";

const seed = buildSeed();

describe("buildSeed", () => {
  it("is the same every time it runs", () => {
    expect(buildSeed()).toEqual(seed);
  });

  it("has about thirty places that pass the place rules", () => {
    expect(seed.places.length).toBeGreaterThanOrEqual(25);
    expect(seed.places.length).toBeLessThanOrEqual(35);
    for (const place of seed.places) {
      const input = {
        ...place,
        lat: Number(place.lat),
        lng: Number(place.lng),
      };
      expect(placeSchema.safeParse(input).success, place.name).toBe(true);
    }
  });

  it("covers every category, price range and the main areas", () => {
    expect(new Set(seed.places.map((p) => p.category))).toEqual(
      new Set(CATEGORIES),
    );
    expect(new Set(seed.places.map((p) => p.priceRange))).toEqual(
      new Set(PRICE_RANGES),
    );
    const areas = new Set(seed.places.map((p) => p.area));
    for (const area of [
      "Canggu",
      "Ubud",
      "Seminyak",
      "Denpasar",
      "Sanur",
      "Uluwatu",
      "Amed",
      "Singaraja",
    ]) {
      expect(areas.has(area), area).toBe(true);
    }
  });

  it("gives every place reviews, reactions and tags", () => {
    for (const place of seed.places) {
      const forPlace = <T extends { placeId: string }>(rows: T[]) =>
        rows.filter((row) => row.placeId === place.id);
      expect(forPlace(seed.reviews).length, place.name).toBeGreaterThanOrEqual(
        2,
      );
      expect(forPlace(seed.reactions).length, place.name).toBeGreaterThan(0);
      expect(forPlace(seed.tags).length, place.name).toBeGreaterThan(0);
    }
  });

  it("has demo users with exactly one admin", () => {
    expect(seed.users.filter((u) => u.role === "admin")).toHaveLength(1);
    expect(seed.users.length).toBeGreaterThanOrEqual(4);
    for (const user of seed.users) expect(user.clerkId).toMatch(/^demo:/);
  });

  it("uses unique, valid ids and one review per person per place", () => {
    const ids = [
      seed.users,
      seed.places,
      seed.reviews,
      seed.reactions,
      seed.tags,
    ]
      .flat()
      .map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(z.uuid().safeParse(id).success).toBe(true);
    const pairs = seed.reviews.map((r) => `${r.placeId}/${r.userId}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });
});
