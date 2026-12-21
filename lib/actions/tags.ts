"use server";

import { and, eq } from "drizzle-orm";
import { revalidateLocalized } from "@/lib/revalidate";
import { requireUser } from "../auth";
import { db } from "../db";
import { placeTags } from "../db/schema";
import { placeTagSchema } from "../validations/place";
import { failure, isActivePlace } from "./guards";
import type { ActionResult } from "./result";

/** Adds the signed-in person's tag to a place, or removes it; each person can give a tag once. */
export async function toggleTag(
  input: unknown,
): Promise<ActionResult<{ active: boolean }>> {
  const user = await requireUser();
  const parsed = placeTagSchema.safeParse(input);
  if (!parsed.success) return failure("Pick one of the tags.");
  const { placeId, tag } = parsed.data;
  if (!(await isActivePlace(placeId))) {
    return failure("This place is not taking tags.");
  }
  const removed = await db
    .delete(placeTags)
    .where(
      and(
        eq(placeTags.placeId, placeId),
        eq(placeTags.userId, user.id),
        eq(placeTags.tag, tag),
      ),
    )
    .returning({ id: placeTags.id });
  if (removed.length === 0) {
    await db
      .insert(placeTags)
      .values({ placeId, userId: user.id, tag })
      .onConflictDoNothing();
  }
  revalidateLocalized(`/places/${placeId}`);
  revalidateLocalized("/");
  return { success: true, data: { active: removed.length === 0 } };
}
