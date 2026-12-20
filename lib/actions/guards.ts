import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { places, reviews } from "../db/schema";
import type { ActionResult } from "./result";

export const failure = (error: string): ActionResult<never> => ({
  success: false,
  error,
});

/** Only live places take reviews, reactions and tags; removed or flagged ones are closed. */
export async function isActivePlace(id: string): Promise<boolean> {
  const [row] = await db
    .select({ id: places.id })
    .from(places)
    .where(and(eq(places.id, id), eq(places.status, "active")))
    .limit(1);
  return Boolean(row);
}

export async function activeReview(id: string) {
  const [row] = await db
    .select({
      id: reviews.id,
      placeId: reviews.placeId,
      userId: reviews.userId,
    })
    .from(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.status, "active")))
    .limit(1);
  return row ?? null;
}
