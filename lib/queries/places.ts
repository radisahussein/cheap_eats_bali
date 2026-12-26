import {
  and,
  arrayOverlaps,
  asc,
  avg,
  count,
  countDistinct,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  or,
  sum,
} from "drizzle-orm";
import type { Category, PlaceTag, PriceRange } from "../constants";
import { db } from "../db";
import { places, placeTags, reviews } from "../db/schema";
import { computeScore } from "../ranking";
import type { PlaceFilters } from "../validations/place-filters";

/** What the map, its list and the place preview need about each place. */
export interface MapPlace {
  id: string;
  /** The readable address segment: /places/<slug>. */
  slug: string;
  name: string;
  lat: number;
  lng: number;
  area: string;
  category: Category;
  priceRange: PriceRange;
  priceNotes: string | null;
  createdAt: Date;
  /** Average of active reviews; null without reviews. */
  rating: number | null;
  reviewCount: number;
  /** Up to three tags, most-used first. */
  topTags: PlaceTag[];
}

const TOP_TAGS = 3;
const SEARCHED = [
  places.name,
  places.area,
  places.description,
  places.priceNotes,
];

/** ILIKE reads % and _ as wildcards, so a search for them must match the characters themselves. */
const containing = (word: string) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

function matching(filters: PlaceFilters) {
  const words = filters.q.split(/\s+/).filter(Boolean);
  return and(
    eq(places.status, "active"),
    filters.area ? eq(places.area, filters.area) : undefined,
    filters.category.length
      ? inArray(places.category, filters.category)
      : undefined,
    filters.price.length
      ? inArray(places.priceRange, filters.price)
      : undefined,
    filters.cuisine.length
      ? arrayOverlaps(places.cuisineTags, filters.cuisine)
      : undefined,
    ...filters.tags.map((tag) =>
      inArray(
        places.id,
        db
          .select({ id: placeTags.placeId })
          .from(placeTags)
          .where(eq(placeTags.tag, tag)),
      ),
    ),
    ...words.map((word) =>
      or(...SEARCHED.map((column) => ilike(column, containing(word)))),
    ),
  );
}

async function topTagsByPlace(placeIds: string[]) {
  const byPlace = new Map<string, PlaceTag[]>();
  if (placeIds.length === 0) return byPlace;
  const rows = await db
    .select({ placeId: placeTags.placeId, tag: placeTags.tag })
    .from(placeTags)
    .where(inArray(placeTags.placeId, placeIds))
    .groupBy(placeTags.placeId, placeTags.tag)
    .orderBy(desc(count()), asc(placeTags.tag));
  for (const { placeId, tag } of rows) {
    const tags = byPlace.get(placeId) ?? [];
    if (tags.length < TOP_TAGS) byPlace.set(placeId, [...tags, tag]);
  }
  return byPlace;
}

/**
 * Active places matching the filters, best first. Categories, price tiers and cuisines
 * match any chosen value; place tags must all be present; every search word must
 * appear in the name, area, description or price list.
 */
export async function listPlaces(filters: PlaceFilters): Promise<MapPlace[]> {
  const rows = await db
    .select({
      id: places.id,
      slug: places.slug,
      name: places.name,
      lat: places.lat,
      lng: places.lng,
      area: places.area,
      category: places.category,
      priceRange: places.priceRange,
      priceNotes: places.priceNotes,
      createdAt: places.createdAt,
      ratingSum: sum(reviews.rating).mapWith(Number),
      reviewCount: count(reviews.id),
    })
    .from(places)
    .leftJoin(
      reviews,
      and(eq(reviews.placeId, places.id), eq(reviews.status, "active")),
    )
    .where(matching(filters))
    .groupBy(places.id)
    .having(
      filters.minRating
        ? gte(avg(reviews.rating), filters.minRating)
        : undefined,
    );
  const tags = await topTagsByPlace(rows.map((row) => row.id));
  const scored = rows.map(({ ratingSum, ...row }) => ({
    ...row,
    lat: Number(row.lat),
    lng: Number(row.lng),
    rating: row.reviewCount > 0 ? (ratingSum ?? 0) / row.reviewCount : null,
    topTags: tags.get(row.id) ?? [],
    score: computeScore(ratingSum ?? 0, row.reviewCount),
  }));
  return scored
    .toSorted(
      (a, b) =>
        b.score - a.score ||
        b.reviewCount - a.reviewCount ||
        a.name.localeCompare(b.name),
    )
    .map(({ score: _, ...place }) => place);
}

/** Areas that have at least one active place, for the area filter. */
export async function listAreas(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ area: places.area })
    .from(places)
    .where(eq(places.status, "active"))
    .orderBy(asc(places.area));
  return rows.map((row) => row.area);
}

/** How many active places and areas the site lists, for the home page's headline numbers. */
export async function getSiteCounts(): Promise<{
  places: number;
  areas: number;
}> {
  const [row] = await db
    .select({
      places: count(),
      areas: countDistinct(places.area),
    })
    .from(places)
    .where(eq(places.status, "active"));
  return { places: row?.places ?? 0, areas: row?.areas ?? 0 };
}
