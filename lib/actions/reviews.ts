"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "../auth";
import { photoRows } from "../cloudinary";
import { db } from "../db";
import { placeImages, reviews } from "../db/schema";
import { usesCloudinary } from "../env";
import { reviewSchema } from "../validations/review";
import { failure, isActivePlace } from "./guards";
import type { ActionResult } from "./result";

// The ranking score is derived from active reviews when places are listed (lib/queries/places.ts),
// so saving a review is all it takes for every caller to see the new order.

/** One review per person per place, by the signed-in person, with any photos they uploaded. */
export async function submitReview(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return failure("Some fields are not valid.");
  const { body, photos, ...fields } = parsed.data;
  if (photos.length > 0 && !usesCloudinary) {
    return failure("Photos must be uploaded here first.");
  }
  if (!(await isActivePlace(fields.placeId))) {
    return failure("This place is not taking reviews.");
  }
  const [review] = await db
    .insert(reviews)
    .values({ ...fields, body: body || null, userId: user.id })
    .onConflictDoNothing()
    .returning({ id: reviews.id });
  if (!review) return failure("You already reviewed this place.");
  if (photos.length > 0) {
    try {
      await db.insert(placeImages).values(
        photoRows(photos, {
          placeId: fields.placeId,
          reviewId: review.id,
          userId: user.id,
        }),
      );
    } catch {
      // No transaction here either, so undo the half-saved review.
      await db.delete(reviews).where(eq(reviews.id, review.id));
      return failure("The photos could not be saved.");
    }
  }
  revalidatePath(`/places/${fields.placeId}`);
  revalidatePath("/");
  return { success: true, data: { id: review.id } };
}
