import type { LatLngBoundsExpression, LatLngTuple } from "leaflet";
import { BALI_BOUNDS } from "@/lib/constants";

export const ISLAND: LatLngBoundsExpression = [
  [BALI_BOUNDS.south, BALI_BOUNDS.west],
  [BALI_BOUNDS.north, BALI_BOUNDS.east],
];
export const LIMIT: [LatLngTuple, LatLngTuple] = [
  [BALI_BOUNDS.south - 0.1, BALI_BOUNDS.west - 0.1],
  [BALI_BOUNDS.north + 0.1, BALI_BOUNDS.east + 0.1],
];
