import { AREAS, type Area } from "./constants";

/** An area's address segment: "Nusa Dua" is /areas/nusa-dua. */
export const areaSlug = (area: Area) => area.toLowerCase().replace(/\s+/g, "-");

export const areaFromSlug = (slug: string): Area | undefined =>
  AREAS.find((area) => areaSlug(area) === slug);

/** An area page with fewer places than this is thin; it stays out of search results and the sitemap. */
export const MIN_INDEXED_PLACES = 3;
