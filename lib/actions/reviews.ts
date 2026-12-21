"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidateLocalized } from "@/lib/revalidate";
import { requireUser } from "../auth";
import { photoRows, uploadedBy } from "../cloudinary";
import { db } from "../db";
import { flags, placeImages, reviews } from "../db/schema";
import { serverTrack } from "../server-analytics";
import { reviewSchema } from "../validations/review";
import { activeReview, failure, isActivePlace } from "./guards";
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
  if (!photos.every((photo) => uploadedBy(user.id, photo))) {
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
  revalidateLocalized(`/places/${fields.placeId}`);
  revalidateLocalized("/");
  await serverTrack(user.id, "review_added", { place_id: fields.placeId });
  return { success: true, data: { id: review.id } };
}

/**
 * The writer takes back their own live review; its photos and helpful marks go with it and they may write a
 * new one. A review an admin hid or removed stays, so the writer cannot wipe a moderation decision.
 */
export async function deleteReview(
  id: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = z.uuid().safeParse(id);
  const review = parsed.success ? await activeReview(parsed.data) : null;
  if (!review || review.userId !== user.id) {
    return failure("That review cannot be deleted.");
  }
  // Reports point at a review by id alone, without a foreign key, so nothing removes them for us.
  await db
    .delete(flags)
    .where(and(eq(flags.targetType, "review"), eq(flags.targetId, review.id)));
  await db.delete(reviews).where(eq(reviews.id, review.id));
  revalidateLocalized(`/places/${review.placeId}`);
  revalidateLocalized("/");
  return { success: true, data: { id: review.id } };
}
