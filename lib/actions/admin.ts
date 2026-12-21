"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidateLocalized } from "@/lib/revalidate";
import { requireAdmin } from "../auth";
import { db } from "../db";
import { flags, places, reviews, users } from "../db/schema";
import { moderationSchema, userAccessSchema } from "../validations/admin";
import { editPlaceSchema, failedFields } from "../validations/place";
import { failure } from "./guards";
import type { ActionResult } from "./result";

/**
 * Decides on a place or review: "keep" closes its reports and shows it again, "remove" hides it
 * for good and closes its reports, "restore" undoes a removal. Admins only.
 */
export async function moderate(
  input: unknown,
): Promise<ActionResult<{ status: "active" | "removed" }>> {
  await requireAdmin();
  const parsed = moderationSchema.safeParse(input);
  if (!parsed.success) return failure("Some fields are not valid.");
  const { targetType, targetId, decision } = parsed.data;
  const table = targetType === "place" ? places : reviews;
  const status = decision === "remove" ? "removed" : "active";

  const [target] = await db
    .update(table)
    .set({ status })
    .where(
      and(
        eq(table.id, targetId),
        decision === "restore"
          ? eq(table.status, "removed")
          : decision === "keep"
            ? ne(table.status, "removed")
            : undefined,
      ),
    )
    .returning({ id: table.id });
  if (!target) return failure("That cannot be changed.");

  if (decision !== "restore") {
    await db
      .update(flags)
      .set({ resolved: true })
      .where(
        and(eq(flags.targetType, targetType), eq(flags.targetId, targetId)),
      );
  }
  revalidateLocalized("/admin");
  revalidateLocalized("/");
  revalidateLocalized("/places/[slug]", "page");
  return { success: true, data: { status } };
}

/** Promotes a member to admin (or demotes an admin other than yourself), or suspends or reinstates one; suspended people can read but not post. Admins only. */
export async function changeUserAccess(
  input: unknown,
): Promise<ActionResult<{ role: "user" | "admin"; suspended: boolean }>> {
  const admin = await requireAdmin();
  const parsed = userAccessSchema.safeParse(input);
  if (!parsed.success) return failure("Some fields are not valid.");
  const { userId, change } = parsed.data;

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target) return failure("That person was not found.");
  if (
    change === "suspend" &&
    (target.role === "admin" || target.id === admin.id)
  )
    return failure("Admins cannot be suspended.");
  if (change === "demote" && target.id === admin.id)
    return failure("You cannot remove your own admin role.");
  if (change === "promote" && target.suspended)
    return failure("Reinstate this person before making them an admin.");

  const [updated] = await db
    .update(users)
    .set(
      change === "promote" || change === "demote"
        ? { role: change === "promote" ? "admin" : "user" }
        : { suspended: change === "suspend" },
    )
    .where(eq(users.id, userId))
    .returning({ role: users.role, suspended: users.suspended });
  revalidateLocalized("/admin");
  return { success: true, data: updated };
}

/** Corrects any place's details or spot, whatever its status; who added it stays the same. Admins only. */
export async function updatePlace(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = editPlaceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Some fields are not valid.",
      fields: failedFields(parsed.error),
    };
  }
  const { id, lat, lng, priceNotes, ...fields } = parsed.data;
  const [current] = await db
    .select({ priceRange: places.priceRange, priceNotes: places.priceNotes })
    .from(places)
    .where(eq(places.id, id));
  if (!current) return failure("That place was not found.");
  const notes = priceNotes || null;
  const repriced =
    current.priceRange !== fields.priceRange || current.priceNotes !== notes;
  const [place] = await db
    .update(places)
    .set({
      ...fields,
      lat: String(lat),
      lng: String(lng),
      priceNotes: notes,
      ...(repriced && { pricesUpdatedAt: new Date() }),
    })
    .where(eq(places.id, id))
    .returning({ id: places.id });
  if (!place) return failure("That place was not found.");
  revalidateLocalized("/admin");
  revalidateLocalized("/");
  revalidateLocalized(`/places/${id}`);
  return { success: true, data: place };
}
