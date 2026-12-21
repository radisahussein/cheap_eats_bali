// Zod Mini: the band's search reads these filters in the browser on every page, where full Zod adds about 60 KB.
import * as z from "zod/mini";
import {
  CATEGORIES,
  type Category,
  CUISINES,
  type Cuisine,
  MIN_RATINGS,
  type MinRating,
  PLACE_TAGS,
  type PlaceTag,
  PRICE_RANGES,
  type PriceRange,
} from "../constants";

export interface PlaceFilters {
  q: string;
  price: PriceRange[];
  category: Category[];
  area?: string;
  minRating?: MinRating;
  cuisine: Cuisine[];
  tags: PlaceTag[];
}

export const NO_FILTERS: PlaceFilters = {
  q: "",
  price: [],
  category: [],
  cuisine: [],
  tags: [],
};

/** Shared links read ?price=lt20k instead of an escaped %3C20k. */
const PRICE_SLUGS: Record<PriceRange, string> = {
  "<20k": "lt20k",
  "20-50k": "20-50k",
  "50-100k": "50-100k",
  ">100k": "gt100k",
};
const PRICE_BY_SLUG = Object.fromEntries(
  PRICE_RANGES.map((range) => [PRICE_SLUGS[range], range]),
);

/** A comma-separated list; unknown values are dropped so an old or edited link still opens. */
const csv = <T>(item: z.ZodMiniType<T>) =>
  z.pipe(
    z.optional(z.string()),
    z.transform((raw) => [
      ...new Set(
        (raw ?? "").split(",").flatMap((value) => {
          const parsed = item.safeParse(value);
          return parsed.success ? [parsed.data] : [];
        }),
      ),
    ]),
  );

// Every field falls back to "no filter" instead of failing, because the input is a URL anyone can edit.
const urlSchema = z.object({
  q: z.catch(z.string().check(z.trim(), z.maxLength(100)), ""),
  price: csv(
    z.pipe(
      z.pipe(
        z.string(),
        z.transform((slug) => PRICE_BY_SLUG[slug]),
      ),
      z.enum(PRICE_RANGES),
    ),
  ),
  cat: csv(z.enum(CATEGORIES)),
  area: z.catch(
    z.optional(z.string().check(z.trim(), z.minLength(1), z.maxLength(100))),
    undefined,
  ),
  min: z.catch(
    z.optional(z.pipe(z.coerce.number(), z.literal(MIN_RATINGS))),
    undefined,
  ),
  cuisine: csv(z.enum(CUISINES)),
  tag: csv(z.enum(PLACE_TAGS)),
});

type SearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

const KEYS = Object.keys(urlSchema.shape) as (keyof typeof urlSchema.shape)[];

function read(params: SearchParamsInput, key: string) {
  const value =
    params instanceof URLSearchParams ? params.get(key) : params[key];
  return (Array.isArray(value) ? value[0] : value) ?? undefined;
}

/** The map's filters from the address bar (the page's searchParams or the browser's URLSearchParams). */
export function parsePlaceFilters(params: SearchParamsInput): PlaceFilters {
  const url = urlSchema.parse(
    Object.fromEntries(KEYS.map((key) => [key, read(params, key)])),
  );
  return {
    q: url.q,
    price: url.price,
    category: url.cat,
    area: url.area,
    minRating: url.min,
    cuisine: url.cuisine,
    tags: url.tag,
  };
}

/** The query string for a set of filters, without the leading "?"; empty when nothing is filtered. */
export function placeFiltersToSearch(filters: PlaceFilters): string {
  const entries: [string, string | undefined][] = [
    ["q", filters.q],
    ["price", filters.price.map((range) => PRICE_SLUGS[range]).join(",")],
    ["cat", filters.category.join(",")],
    ["area", filters.area],
    ["min", filters.minRating?.toString()],
    ["cuisine", filters.cuisine.join(",")],
    ["tag", filters.tags.join(",")],
  ];
  const params = new URLSearchParams(
    entries.filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
  // List values never contain commas, so the separators can stay readable; a comma inside q parses the same either way.
  return params.toString().replaceAll("%2C", ",");
}

/** The names of the filters that differ between two sets, for the filter_used event; the search text is not a filter. */
export function changedFilters(a: PlaceFilters, b: PlaceFilters): string[] {
  const { q: _a, ...before } = a;
  const { q: _b, ...after } = b;
  return (Object.keys(after) as (keyof typeof after)[]).filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
}
