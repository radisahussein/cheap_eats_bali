import { z } from "zod";
import {
  AREAS,
  BALI_BOUNDS,
  CATEGORIES,
  CUISINES,
  MAX_PLACE_PHOTOS,
  PLACE_TAGS,
  PRICE_RANGES,
} from "../constants";

export const placeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  lat: z.number().min(BALI_BOUNDS.south).max(BALI_BOUNDS.north),
  lng: z.number().min(BALI_BOUNDS.west).max(BALI_BOUNDS.east),
  area: z.enum(AREAS),
  category: z.enum(CATEGORIES),
  priceRange: z.enum(PRICE_RANGES),
  priceNotes: z.string().trim().max(500).optional(),
  cuisineTags: z.array(z.enum(CUISINES)).max(5).default([]),
});

export type PlaceInput = z.infer<typeof placeSchema>;

/** A photo already uploaded to Cloudinary. */
export const photoSchema = z.object({
  publicId: z.string().min(1).max(200),
  url: z.url({ protocol: /^https$/ }).max(500),
});
export type PlacePhoto = z.infer<typeof photoSchema>;

/** What the submit form sends: the place plus its uploaded photos. */
export const submitPlaceSchema = placeSchema.extend({
  photos: z.array(photoSchema).max(MAX_PLACE_PHOTOS).default([]),
});
export type SubmitPlaceInput = z.input<typeof submitPlaceSchema>;

export type SubmitField =
  | "name"
  | "description"
  | "location"
  | "area"
  | "category"
  | "priceRange"
  | "priceNotes"
  | "cuisineTags"
  | "photos";

/** The form fields a failed parse points at, in form order; both coordinates are the one "location" field. */
export function failedFields(error: z.ZodError): SubmitField[] {
  const failed = new Set(
    error.issues.map(({ path }) =>
      path[0] === "lat" || path[0] === "lng" ? "location" : String(path[0]),
    ),
  );
  return FORM_ORDER.filter((field) => failed.has(field));
}
const FORM_ORDER: SubmitField[] = [
  "location",
  "name",
  "category",
  "area",
  "priceRange",
  "priceNotes",
  "cuisineTags",
  "description",
  "photos",
];

export const placeTagSchema = z.object({
  placeId: z.uuid(),
  tag: z.enum(PLACE_TAGS),
});
