import { z } from "zod";
import {
  BALI_BOUNDS,
  CATEGORIES,
  PLACE_TAGS,
  PRICE_RANGES,
} from "../constants";

export const placeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  lat: z.number().min(BALI_BOUNDS.south).max(BALI_BOUNDS.north),
  lng: z.number().min(BALI_BOUNDS.west).max(BALI_BOUNDS.east),
  area: z.string().trim().min(1).max(100),
  category: z.enum(CATEGORIES),
  priceRange: z.enum(PRICE_RANGES),
  priceNotes: z.string().trim().max(500).optional(),
  cuisineTags: z.array(z.string().trim().min(1).max(30)).max(5).default([]),
});

export type PlaceInput = z.infer<typeof placeSchema>;

export const placeTagSchema = z.object({
  placeId: z.uuid(),
  tag: z.enum(PLACE_TAGS),
});
