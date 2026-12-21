"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidateLocalized } from "@/lib/revalidate";
import { requireUser } from "../auth";
import { db } from "../db";
import { reviewVotes } from "../db/schema";
import { activeReview, failure } from "./guards";
import type { ActionResult } from "./result";

/** Marks a review helpful, or takes the mark back. Not for your own review; one mark per person. */
export async function toggleReviewVote(
  reviewId: unknown,
): Promise<ActionResult<{ active: boolean }>> {
  const user = await requireUser();
  const id = z.uuid().safeParse(reviewId);
  if (!id.success) return failure("That review does not exist.");
  const review = await activeReview(id.data);
  if (!review) return failure("That review does not exist.");
  if (review.userId === user.id) {
    return failure("You cannot mark your own review as helpful.");
  }
  const removed = await db
    .delete(reviewVotes)
    .where(
      and(eq(reviewVotes.reviewId, review.id), eq(reviewVotes.userId, user.id)),
    )
    .returning({ id: reviewVotes.id });
  if (removed.length === 0) {
    await db
      .insert(reviewVotes)
      .values({ reviewId: review.id, userId: user.id })
      .onConflictDoNothing();
  }
  revalidateLocalized(`/places/${review.placeId}`);
  return { success: true, data: { active: removed.length === 0 } };
}
