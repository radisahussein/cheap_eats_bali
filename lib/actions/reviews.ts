"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../auth";
import { db } from "../db";
import { reviews } from "../db/schema";
import { reviewSchema } from "../validations/review";
import { failure, isActivePlace } from "./guards";
import type { ActionResult } from "./result";

// The ranking score is derived from active reviews when places are listed (lib/queries/places.ts),
// so saving a review is all it takes for every caller to see the new order.

/** One review per person per place, by the signed-in person. */
export async function submitReview(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return failure("Some fields are not valid.");
  const { body, ...fields } = parsed.data;
  if (!(await isActivePlace(fields.placeId))) {
    return failure("This place is not taking reviews.");
  }
  const [review] = await db
    .insert(reviews)
    .values({ ...fields, body: body || null, userId: user.id })
    .onConflictDoNothing()
    .returning({ id: reviews.id });
  if (!review) return failure("You already reviewed this place.");
  revalidatePath(`/places/${fields.placeId}`);
  revalidatePath("/");
  return { success: true, data: { id: review.id } };
}
