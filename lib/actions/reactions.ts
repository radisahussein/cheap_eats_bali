"use server";

import { and, eq } from "drizzle-orm";
import { revalidateLocalized } from "@/lib/revalidate";
import { getCurrentUser } from "../auth";
import { db } from "../db";
import { placeReactions } from "../db/schema";
import { reactorHash } from "../reactor";
import { reactionSchema } from "../validations/review";
import { failure, isActivePlace } from "./guards";
import type { ActionResult } from "./result";

/** Adds the visitor's emoji, or takes it back if they already gave it. Signed-out visitors may react. */
export async function toggleReaction(
  input: unknown,
): Promise<ActionResult<{ active: boolean }>> {
  const parsed = reactionSchema.safeParse(input);
  if (!parsed.success) return failure("Pick one of the reactions.");
  const { placeId, emoji } = parsed.data;
  if (!(await isActivePlace(placeId))) {
    return failure("This place is not taking reactions.");
  }
  const user = await getCurrentUser();
  const ipHash = await reactorHash(user?.id ?? null);
  const mine = and(
    eq(placeReactions.placeId, placeId),
    eq(placeReactions.ipHash, ipHash),
    eq(placeReactions.emoji, emoji),
  );
  const removed = await db
    .delete(placeReactions)
    .where(mine)
    .returning({ id: placeReactions.id });
  if (removed.length === 0) {
    await db
      .insert(placeReactions)
      .values({ placeId, emoji, ipHash, userId: user?.id ?? null })
      .onConflictDoNothing();
  }
  revalidateLocalized(`/places/${placeId}`);
  return { success: true, data: { active: removed.length === 0 } };
}
