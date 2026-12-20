import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { places, reviews } from "@/lib/db/schema";
import { buildSeed } from "@/lib/db/seed";
import { findActivePlace, listAreas, listPlaces } from "@/lib/queries/places";
import { NO_FILTERS, type PlaceFilters } from "@/lib/validations/place-filters";

const seed = buildSeed();
const names = async (filters: Partial<PlaceFilters>) =>
  (await listPlaces({ ...NO_FILTERS, ...filters })).map((place) => place.name);

// The spec: the map shows active places, filterable by area, price, rating, cuisine,
// category and place tags, searchable by name or keyword, ranked by score.
describe("listPlaces on the seeded local database", () => {
  it("returns every place once, ranked by Bayesian score, then by review count and name", async () => {
    const all = await names({});
    expect(all).toHaveLength(seed.places.length);
    expect(new Set(all).size).toBe(seed.places.length);
    // Four places share 5, 5, 4 (score 4.08); four reviews of 5, 5, 4, 4 score 4.07.
    expect(all.slice(0, 5)).toEqual([
      "Warung Babi Guling Bli Gede",
      "Warung Lawar Pak Ketut Sudi",
      "Warung Nasi Sambal Kebun",
      "Warung Pepes Mbok Rai",
      "Nasi Pedas Simpang Lima",
    ]);
    expect(all.at(-1)).toBe("Kafe Surfer Hemat");
  });

  it("gives each place its coordinates, average rating, review count and three most-used tags", async () => {
    const all = await listPlaces(NO_FILTERS);
    const kebun = all.find((p) => p.name === "Warung Nasi Sambal Kebun");
    expect(kebun).toMatchObject({
      lat: -8.643,
      lng: 115.142,
      area: "Canggu",
      category: "warung",
      priceRange: "<20k",
      priceNotes: "Nasi campur ayam 15rb\nNasi campur telur 12rb\nEs teh 4rb",
      reviewCount: 3,
      topTags: ["cash_only", "local_crowd", "takeaway"],
    });
    expect(kebun?.rating).toBeCloseTo(14 / 3);
    // Four tags, one used by every reviewer: three are kept, ties in the spec's tag order.
    const kopi = all.find((p) => p.name === "Kedai Kopi Sawah Pagi");
    expect(kopi?.topTags).toEqual(["fast_wifi", "quiet", "wfh_friendly"]);
  });

  it("filters by area", async () => {
    expect(await names({ area: "Ubud" })).toEqual([
      "Warung Lawar Pak Ketut Sudi",
      "Kantin Sayur Hijau",
      "Babi Guling Kayu Bakar",
    ]);
  });

  it("matches any chosen category and any chosen price tier, and both together", async () => {
    expect(
      await names({ category: ["street_food", "food_court"], price: ["<20k"] }),
    ).toEqual([
      "Pecel Lele Lampu Kuning",
      "Bakso Gerobak Pak Darto",
      "Mie Ayam Gang Sempit",
      "Food Court Pasar Petang",
      "Pusat Jajanan Lapangan Renon",
      "Food Court Terminal Jembrana",
      "Nasi Jinggo Simpang Culik",
      "Sate Lilit Pinggir Jalan",
    ]);
  });

  it("keeps places whose average rating reaches the minimum, 4.5 included", async () => {
    expect(await names({ minRating: 4.5 })).toEqual([
      "Warung Babi Guling Bli Gede",
      "Warung Lawar Pak Ketut Sudi",
      "Warung Nasi Sambal Kebun",
      "Warung Pepes Mbok Rai",
      "Nasi Pedas Simpang Lima",
      "Bakso Gerobak Pak Darto",
      "Mie Ayam Gang Sempit",
      "Siobak Pojok Pelabuhan",
      "Warung Tipat Cantok Bu Komang",
    ]);
  });

  it("matches any chosen cuisine", async () => {
    expect(await names({ cuisine: ["padang", "chinese"] })).toEqual([
      "Rumah Makan Minang Bundo Ani",
      "Siobak Pojok Pelabuhan",
      "Warung Lontong Laguna",
    ]);
  });

  it("needs every chosen place tag", async () => {
    expect(await names({ tags: ["fast_wifi", "wfh_friendly"] })).toEqual([
      "Kantin Sayur Hijau",
      "Kedai Kopi Sawah Pagi",
      "Kafe Surfer Hemat",
    ]);
  });

  it("searches names, descriptions and price lists, ignoring case and word order", async () => {
    // The Gianyar night market only mentions babi guling in its description.
    expect(await names({ q: "guling BABI" })).toEqual([
      "Warung Babi Guling Bli Gede",
      "Lapak Senja Gianyar",
      "Babi Guling Kayu Bakar",
    ]);
    // Kafe Surfer Hemat sells kopi susu but has no "kopi" in its name; Kafe Buku
    // lists "Kopi tubruk" and "Teh susu", so each word appears somewhere.
    expect(await names({ q: "kopi susu" })).toEqual([
      "Kafe Buku Pantai Utara",
      "Kedai Kopi Sawah Pagi",
      "Kafe Surfer Hemat",
    ]);
    expect(await names({ q: "sanur" })).toEqual([
      "Warung Pepes Mbok Rai",
      "Restoran Taman Teratai",
      "Sate Lilit Pinggir Jalan",
    ]);
  });

  it("treats % and _ in a search as plain characters", async () => {
    expect(await names({ q: "_" })).toEqual([]);
    expect(await names({ q: "%" })).toEqual([]);
  });

  it("returns nothing when the filters match no place", async () => {
    expect(await names({ area: "Ubud", price: [">100k"] })).toEqual([]);
  });
});

describe("listAreas", () => {
  it("lists each area with an active place once, in alphabetical order", async () => {
    const areas = await listAreas();
    expect(areas).toEqual([...new Set(seed.places.map((p) => p.area))].sort());
    expect(areas[0]).toBe("Amed");
  });
});

// These tests change the database, so they run last in this file.
describe("places under review or removed", () => {
  it("leaves them off the map, out of the area list and unreachable by id", async () => {
    const removed = seed.places.find((p) => p.area === "Negara");
    const flagged = seed.places.find((p) => p.name === "Kafe Surfer Hemat");
    if (!removed || !flagged) throw new Error("Seed places missing");
    await db
      .update(places)
      .set({ status: "removed" })
      .where(eq(places.id, removed.id));
    await db
      .update(places)
      .set({ status: "flagged" })
      .where(eq(places.id, flagged.id));

    const all = await names({});
    expect(all).toHaveLength(seed.places.length - 2);
    expect(all).not.toContain(removed.name);
    expect(all).not.toContain(flagged.name);
    expect(await listAreas()).not.toContain("Negara");
    expect(await findActivePlace(removed.id)).toBeNull();
    expect(await findActivePlace(flagged.id)).toBeNull();
  });

  it("finds an active place by id", async () => {
    const pepes = seed.places.find((p) => p.name === "Warung Pepes Mbok Rai");
    expect(await findActivePlace(pepes?.id ?? "")).toMatchObject({
      name: "Warung Pepes Mbok Rai",
      area: "Sanur",
    });
  });

  it("counts only active reviews in the rating", async () => {
    const pepes = seed.places.find((p) => p.name === "Warung Pepes Mbok Rai");
    const fourStar = seed.reviews.find(
      (r) => r.placeId === pepes?.id && r.rating === 4,
    );
    if (!fourStar) throw new Error("Pepes has a 4-star review in the seed");
    await db
      .update(reviews)
      .set({ status: "removed" })
      .where(eq(reviews.id, fourStar.id));

    const [place] = await listPlaces({ ...NO_FILTERS, q: "Mbok Rai" });
    expect(place).toMatchObject({ reviewCount: 2, rating: 5 });
  });
});
