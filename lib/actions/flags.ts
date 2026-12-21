"use server";

import { and, countDistinct, eq } from "drizzle-orm";
import { revalidateLocalized } from "@/lib/revalidate";
import { getCurrentUser } from "../auth";
import { AUTO_FLAG_THRESHOLD } from "../constants";
import { db } from "../db";
import { flags, places, reviews, users } from "../db/schema";
import { flagSchema } from "../validations/flag";
import { activeReview, failure, isActivePlace } from "./guards";
import type { ActionResult } from "./result";

/**
 * Reports a place or review; anyone may. Once AUTO_FLAG_THRESHOLD signed-in members in good standing have an
 * unresolved report on a target it is hidden (status "flagged") until an admin decides.
 */
export async function submitFlag(
  input: unknown,
): Promise<ActionResult<{ hidden: boolean }>> {
  const parsed = flagSchema.safeParse(input);
  if (!parsed.success) return failure("Some fields are not valid.");
  const { targetType, targetId, reason } = parsed.data;
  const review = targetType === "review" ? await activeReview(targetId) : null;
  const exists =
    targetType === "place" ? await isActivePlace(targetId) : Boolean(review);
  if (!exists) return failure("That cannot be reported.");

  const user = await getCurrentUser();
  await db
    .insert(flags)
    .values({ targetType, targetId, reason, reportedBy: user?.id ?? null })
    .onConflictDoNothing();
  const [{ open }] = await db
    // Reports from signed-out visitors (no reporter) and suspended members reach the queue but never count toward hiding.
    .select({ open: countDistinct(flags.reportedBy) })
    .from(flags)
    .innerJoin(users, eq(users.id, flags.reportedBy))
    .where(
      and(
        eq(flags.targetType, targetType),
        eq(flags.targetId, targetId),
        eq(flags.resolved, false),
        eq(users.suspended, false),
      ),
    );
  const hidden = open >= AUTO_FLAG_THRESHOLD;
  if (hidden) {
    const table = targetType === "place" ? places : reviews;
    await db
      .update(table)
      .set({ status: "flagged" })
      .where(and(eq(table.id, targetId), eq(table.status, "active")));
  }
  revalidateLocalized(`/places/${review?.placeId ?? targetId}`);
  revalidateLocalized("/");
  return { success: true, data: { hidden } };
}
