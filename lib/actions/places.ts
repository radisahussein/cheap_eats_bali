"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "../auth";
import { photoUrl, signUpload } from "../cloudinary";
import { db } from "../db";
import { placeImages, places } from "../db/schema";
import { usesCloudinary } from "../env";
import { failedFields, submitPlaceSchema } from "../validations/place";
import type { ActionResult } from "./result";

// Arcjet runs in proxy.ts on every server action, which is a POST to the page that calls it.

/** Signed parameters for one direct photo upload to Cloudinary; people who are signed out get none. */
export async function signPhotoUpload(): Promise<
  ActionResult<ReturnType<typeof signUpload>>
> {
  await requireUser();
  if (!usesCloudinary) {
    return { success: false, error: "Photo uploads are not set up." };
  }
  return { success: true, data: signUpload() };
}

/** Adds a place straight to the map, as the signed-in person. */
export async function submitPlace(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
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
  if (photos.length > 0 && !usesCloudinary) {
    return { success: false, error: "Photos must be uploaded here first." };
  }

  const [place] = await db
    .insert(places)
    .values({
      ...fields,
      lat: String(lat),
      lng: String(lng),
      priceNotes: priceNotes || null,
      submittedBy: user.id,
    })
    .returning({ id: places.id });
  if (photos.length > 0) {
    try {
      await db.insert(placeImages).values(
        photos.map((photo) => ({
          placeId: place.id,
          userId: user.id,
          cloudinaryId: photo.publicId,
          url: photoUrl(photo.publicId),
        })),
      );
    } catch {
      // The database has no transaction here, so undo the half-added place.
      await db.delete(places).where(eq(places.id, place.id));
      return { success: false, error: "The photos could not be saved." };
    }
  }
  revalidatePath("/");
  return { success: true, data: { id: place.id } };
}
