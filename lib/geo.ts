import { AREA_CENTERS, AREAS, type Area } from "./constants";

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in kilometres (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.lat)) *
      Math.cos(radians(b.lat)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** A copy of the items, nearest to the point first. */
export function nearestFirst<T extends LatLng>(
  from: LatLng,
  items: readonly T[],
): T[] {
  return items
    .map((item) => ({ item, km: distanceKm(from, item) }))
    .sort((a, b) => a.km - b.km)
    .map(({ item }) => item);
}

/** The area whose centre is closest to a spot. */
export function nearestArea(point: LatLng): Area {
  const [nearest] = nearestFirst(
    point,
    AREAS.map((area) => ({ area, ...AREA_CENTERS[area] })),
  );
  return nearest.area;
}

/** "350 m" under 1 km, one decimal under 10 km, whole kilometres above, in the reader's locale. */
export function formatDistance(km: number, locale: string): string {
  const metres = Math.max(10, Math.round(km * 100) * 10);
  if (metres < 1000) {
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "meter",
    }).format(metres);
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilometer",
    maximumFractionDigits: km < 10 ? 1 : 0,
  }).format(km);
}
