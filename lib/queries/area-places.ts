import { and, eq } from "drizzle-orm";
import { cache } from "react";
import { type Area, PRICE_RANGES } from "../constants";
import { db } from "../db";
import { places } from "../db/schema";
import { NO_FILTERS } from "../validations/place-filters";
import { listPlaces, type MapPlace } from "./places";

export interface AreaPlace extends MapPlace {
  cuisines: string[];
  /** When the place was added or its prices last changed. */
  updatedAt: Date;
}

/**
 * An area's active places, cheapest price range first and best scored within each, with what the page's structured
 * data needs beyond the map's fields. Cached per request, so the page and its metadata share one query.
 */
export const getAreaPlaces = cache(async (area: Area): Promise<AreaPlace[]> => {
  const [listed, extra] = await Promise.all([
    listPlaces({ ...NO_FILTERS, area }),
    db
      .select({
        id: places.id,
        cuisines: places.cuisineTags,
        createdAt: places.createdAt,
        pricesUpdatedAt: places.pricesUpdatedAt,
      })
      .from(places)
      .where(and(eq(places.area, area), eq(places.status, "active"))),
  ]);
  const byId = new Map(extra.map((row) => [row.id, row]));
  return listed
    .map((place) => {
      const row = byId.get(place.id);
      return {
        ...place,
        cuisines: row?.cuisines ?? [],
        updatedAt: row?.pricesUpdatedAt ?? place.createdAt,
      };
    })
    .toSorted(
      (a, b) =>
        PRICE_RANGES.indexOf(a.priceRange) - PRICE_RANGES.indexOf(b.priceRange),
    );
});
