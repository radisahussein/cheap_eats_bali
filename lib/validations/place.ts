// Zod Mini: the map and the submit form check places in the browser, where full Zod adds about 60 KB.
import * as z from "zod/mini";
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
  name: z.string().check(z.trim(), z.minLength(2), z.maxLength(100)),
  description: z.string().check(z.trim(), z.minLength(10), z.maxLength(1000)),
  lat: z.number().check(z.gte(BALI_BOUNDS.south), z.lte(BALI_BOUNDS.north)),
  lng: z.number().check(z.gte(BALI_BOUNDS.west), z.lte(BALI_BOUNDS.east)),
  area: z.enum(AREAS),
  category: z.enum(CATEGORIES),
  priceRange: z.enum(PRICE_RANGES),
  priceNotes: z.optional(z.string().check(z.trim(), z.maxLength(500))),
  cuisineTags: z._default(z.array(z.enum(CUISINES)).check(z.maxLength(5)), []),
});

/** A spot on the map, which must be on Bali. */
export const locationSchema = z.pick(placeSchema, { lat: true, lng: true });

/** What an admin sends to correct a place; its photos stay as they are. */
export const editPlaceSchema = z.extend(placeSchema, { id: z.uuid() });

/** A photo already uploaded to Cloudinary, in the shape signUpload makes: a fresh uuid and a code tying it to its uploader. */
const photoSchema = z.object({
  publicId: z
    .string()
    .check(
      z.regex(
        new RegExp(
          `^${CLOUDINARY_FOLDER}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}_[0-9a-f]{32}$`,
        ),
      ),
    ),
});
export type PlacePhoto = z.infer<typeof photoSchema>;
export const photosSchema = z._default(
  z.array(photoSchema).check(z.maxLength(MAX_PHOTOS)),
  [],
);

/** What the submit form sends: the place plus its uploaded photos. */
export const submitPlaceSchema = z.extend(placeSchema, {
  photos: photosSchema,
});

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
export function failedFields(error: z.core.$ZodError): SubmitField[] {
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
