import {
  and,
  asc,
  avg,
  countDistinct,
  desc,
  eq,
  getTableColumns,
  ilike,
  ne,
} from "drizzle-orm";
import type { Cuisine } from "../constants";
import { db } from "../db";
import { flags, places, reviews, users } from "../db/schema";

/**
 * The counts on the admin page's stats line. Removed places and reviews do not count; removed places are counted
 * apart, because the Places tab lists them and its count has to add up.
 */
export async function getAdminStats() {
  const [placeCount, removedCount, reviewCount, userCount, reportCount] =
    await Promise.all([
      db.$count(places, ne(places.status, "removed")),
      db.$count(places, eq(places.status, "removed")),
      db.$count(reviews, ne(reviews.status, "removed")),
      db.$count(users),
      db.$count(flags, eq(flags.resolved, false)),
    ]);
  return {
    places: placeCount,
    removedPlaces: removedCount,
    reviews: reviewCount,
    users: userCount,
    reports: reportCount,
  };
}

export interface ReportItem {
  targetType: "place" | "review";
  targetId: string;
  /** The reported place, or the place the reported review is on. */
  placeName: string;
  /** The start of the reported review's text; empty for a place or a review without text. */
  excerpt: string;
  placeId: string;
  /** Hidden automatically once enough people reported it. */
  hidden: boolean;
  reports: { reason: string; reporter: string | null; createdAt: Date }[];
  latest: Date;
}

const EXCERPT_CHARS = 120;

/** The reported place, or the reported review with its place; undefined when it is gone. */
async function reportTarget(targetType: "place" | "review", targetId: string) {
  if (targetType === "place") {
    const [place] = await db
      .select({
        placeName: places.name,
        placeId: places.id,
        status: places.status,
      })
      .from(places)
      .where(eq(places.id, targetId));
    return place && { ...place, excerpt: "" };
  }
  const [review] = await db
    .select({
      placeName: places.name,
      placeId: reviews.placeId,
      status: reviews.status,
      body: reviews.body,
    })
    .from(reviews)
    .innerJoin(places, eq(places.id, reviews.placeId))
    .where(eq(reviews.id, targetId));
  return (
    review && {
      ...review,
      excerpt: (review.body ?? "").slice(0, EXCERPT_CHARS),
    }
  );
}

/** Open reports grouped by what was reported, newest first. */
export async function getReportQueue(): Promise<ReportItem[]> {
  const open = await db
    .select({
      targetType: flags.targetType,
      targetId: flags.targetId,
      reason: flags.reason,
      createdAt: flags.createdAt,
      reporter: users.username,
    })
    .from(flags)
    .leftJoin(users, eq(users.id, flags.reportedBy))
    .where(eq(flags.resolved, false))
    .orderBy(desc(flags.createdAt));

  const groups = Map.groupBy(open, (f) => `${f.targetType}:${f.targetId}`);
  const items = await Promise.all(
    [...groups.values()].map(async (rows): Promise<ReportItem | null> => {
      const { targetType, targetId } = rows[0];
      const target = await reportTarget(targetType, targetId);
      if (!target || target.status === "removed") return null;
      return {
        targetType,
        targetId,
        placeName: target.placeName,
        excerpt: target.excerpt,
        placeId: target.placeId,
        hidden: target.status === "flagged",
        reports: rows.map(({ reason, reporter, createdAt }) => ({
          reason,
          reporter,
          createdAt,
        })),
        latest: rows[0].createdAt,
      };
    }),
  );
  return items.filter((item) => item !== null);
}

export interface AdminPlace {
  id: string;
  name: string;
  area: string;
  status: "active" | "flagged" | "removed";
  rating: number | null;
  createdAt: Date;
}

/** Every place whatever its status, newest first, optionally narrowed to names containing `q`. */
export async function getAdminPlaces(q = ""): Promise<AdminPlace[]> {
  const term = q.trim().replace(/[\\%_]/g, "\\$&");
  const rows = await db
    .select({
      id: places.id,
      name: places.name,
      area: places.area,
      status: places.status,
      createdAt: places.createdAt,
      rating: avg(reviews.rating),
    })
    .from(places)
    .leftJoin(
      reviews,
      and(eq(reviews.placeId, places.id), eq(reviews.status, "active")),
    )
    .where(term ? ilike(places.name, `%${term}%`) : undefined)
    .groupBy(places.id)
    .orderBy(desc(places.createdAt), asc(places.name));
  return rows.map((row) => ({
    ...row,
    rating: row.rating === null ? null : Number(row.rating),
  }));
}

export interface AdminUser {
  id: string;
  username: string;
  avatarUrl: string | null;
  role: "user" | "admin";
  suspended: boolean;
  createdAt: Date;
  places: number;
  reviews: number;
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const rows = await db
    .select({
      ...getTableColumns(users),
      places: countDistinct(places.id),
      reviews: countDistinct(reviews.id),
    })
    .from(users)
    .leftJoin(
      places,
      and(eq(places.submittedBy, users.id), ne(places.status, "removed")),
    )
    .leftJoin(
      reviews,
      and(eq(reviews.userId, users.id), ne(reviews.status, "removed")),
    )
    .groupBy(users.id)
    .orderBy(asc(users.role), desc(users.createdAt));
  return rows.map(({ clerkId: _clerkId, ...user }) => user);
}

/** A place as the edit form starts from it, whatever its status; null when there is none. */
export async function getEditablePlace(id: string) {
  const [place] = await db.select().from(places).where(eq(places.id, id));
  if (!place) return null;
  return {
    id: place.id,
    point: { lat: Number(place.lat), lng: Number(place.lng) },
    values: {
      name: place.name,
      category: place.category,
      area: place.area,
      priceRange: place.priceRange,
      priceNotes: place.priceNotes ?? "",
      cuisineTags: (place.cuisineTags ?? []) as Cuisine[],
      description: place.description,
    },
  };
}
