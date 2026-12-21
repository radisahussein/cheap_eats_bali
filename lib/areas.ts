import { AREAS, type Area } from "./constants";

/** An area's address segment: "Nusa Dua" is /areas/nusa-dua. */
export const areaSlug = (area: Area) => area.toLowerCase().replace(/\s+/g, "-");

export const areaFromSlug = (slug: string): Area | undefined =>
  AREAS.find((area) => areaSlug(area) === slug);
