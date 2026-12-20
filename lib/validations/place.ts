import { z } from "zod";
import {
  AREAS,
  BALI_BOUNDS,
  CATEGORIES,
  CLOUDINARY_FOLDER,
  CUISINES,
  MAX_PHOTOS,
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

/** A spot on the map, which must be on Bali. */
export const locationSchema = placeSchema.pick({ lat: true, lng: true });

/** What an admin sends to correct a place; its photos stay as they are. */
export const editPlaceSchema = placeSchema.extend({ id: z.uuid() });

/** A photo already uploaded to Cloudinary: only an id this app signed, in the shape signUpload makes. */
const photoSchema = z.object({
  publicId: z
    .string()
    .startsWith(`${CLOUDINARY_FOLDER}/`)
    .refine(
      (id) =>
        z.uuid().safeParse(id.slice(CLOUDINARY_FOLDER.length + 1)).success,
    ),
});
export type PlacePhoto = z.infer<typeof photoSchema>;
export const photosSchema = z.array(photoSchema).max(MAX_PHOTOS).default([]);

/** What the submit form sends: the place plus its uploaded photos. */
export const submitPlaceSchema = placeSchema.extend({ photos: photosSchema });

type SubmitField =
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
