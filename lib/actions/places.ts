"use server";

import { eq, like } from "drizzle-orm";
import { revalidateLocalized } from "@/lib/revalidate";
import { requireUser } from "../auth";
import { photoRows, signUpload, uploadedBy } from "../cloudinary";
import { db } from "../db";
import { placeImages, places } from "../db/schema";
import { usesCloudinary } from "../env";
import { serverTrack } from "../server-analytics";
import { freeSlug, placeSlugBase } from "../slug";
import { failedFields, submitPlaceSchema } from "../validations/place";
import type { ActionResult } from "./result";

// Arcjet runs in proxy.ts on every server action, which is a POST to the page that calls it.

/** Signed parameters for one direct photo upload to Cloudinary; people who are signed out get none. */
export async function signPhotoUpload(): Promise<
  ActionResult<ReturnType<typeof signUpload>>
> {
  const user = await requireUser();
  if (!usesCloudinary) {
    return { success: false, error: "Photo uploads are not set up." };
  }
  return { success: true, data: signUpload(user.id) };
}

/** A slug from the place's name and area that no other place has. */
async function newPlaceSlug(name: string, area: string) {
  const base = placeSlugBase(name, area);
  const rows = await db
    .select({ slug: places.slug })
    .from(places)
    .where(like(places.slug, `${base}%`));
  return freeSlug(base, new Set(rows.map((row) => row.slug)));
}

/** Adds a place straight to the map, as the signed-in person. */
export async function submitPlace(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await requireUser();
  const parsed = submitPlaceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Some fields are not valid.",
      fields: failedFields(parsed.error),
    };
  }
  const { photos, lat, lng, priceNotes, ...fields } = parsed.data;
  if (!photos.every((photo) => uploadedBy(user.id, photo))) {
    return { success: false, error: "Photos must be uploaded here first." };
  }

  const [place] = await db
    .insert(places)
    .values({
      ...fields,
      slug: await newPlaceSlug(fields.name, fields.area),
      lat: String(lat),
      lng: String(lng),
      priceNotes: priceNotes || null,
      submittedBy: user.id,
    })
    .returning({ id: places.id, slug: places.slug });
  if (photos.length > 0) {
    try {
      await db
        .insert(placeImages)
        .values(photoRows(photos, { placeId: place.id, userId: user.id }));
    } catch {
      // The database has no transaction here, so undo the half-added place.
      await db.delete(places).where(eq(places.id, place.id));
      return { success: false, error: "The photos could not be saved." };
    }
  }
  revalidateLocalized("/");
  await serverTrack(user.id, "place_added", {
    place_id: place.id,
    area: fields.area,
  });
  return { success: true, data: { id: place.id, slug: place.slug } };
}
