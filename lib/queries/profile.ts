import { and, avg, count, desc, eq, inArray } from "drizzle-orm";
import type { Category, PriceRange } from "../constants";
import { db } from "../db";
import { placeImages, places, reviews, users } from "../db/schema";
import type { ReviewItem } from "./place-detail";

export interface ProfilePlace {
  id: string;
  name: string;
  area: string;
  category: Category;
  priceRange: PriceRange;
  priceNotes: string | null;
  rating: number | null;
  reviewCount: number;
}

interface ProfileReview extends ReviewItem {
  place: { id: string; name: string };
}

export interface Profile {
  username: string;
  avatarUrl: string | null;
  createdAt: Date;
  places: ProfilePlace[];
  reviews: ProfileReview[];
  /** Mean of the ratings this person gave in the reviews listed here; null without any. */
  averageGiven: number | null;
}

/** The person's active places with their rating from active reviews, newest first. */
function placesBy(userId: string) {
  return db
    .select({
      id: places.id,
      name: places.name,
      area: places.area,
      category: places.category,
      priceRange: places.priceRange,
      priceNotes: places.priceNotes,
      rating: avg(reviews.rating),
      reviewCount: count(reviews.id),
    })
    .from(places)
    .leftJoin(
      reviews,
      and(eq(reviews.placeId, places.id), eq(reviews.status, "active")),
    )
    .where(and(eq(places.submittedBy, userId), eq(places.status, "active")))
    .groupBy(places.id)
    .orderBy(desc(places.createdAt));
}

/** The person's active reviews of active places, newest first, with their photos; anonymous ones only when `own`. */
async function reviewsBy(
  user: { id: string; username: string; avatarUrl: string | null },
  own: boolean,
): Promise<ProfileReview[]> {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      body: reviews.body,
      emojiTags: reviews.emojiTags,
      isAnonymous: reviews.isAnonymous,
      createdAt: reviews.createdAt,
      place: { id: places.id, name: places.name },
    })
    .from(reviews)
    .innerJoin(places, eq(places.id, reviews.placeId))
    .where(
      and(
        eq(reviews.userId, user.id),
        eq(reviews.status, "active"),
        own ? undefined : eq(reviews.isAnonymous, false),
        eq(places.status, "active"),
      ),
    )
    .orderBy(desc(reviews.createdAt));
  const images = rows.length
    ? await db
        .select({ reviewId: placeImages.reviewId, url: placeImages.url })
        .from(placeImages)
        .where(
          inArray(
            placeImages.reviewId,
            rows.map((row) => row.id),
          ),
        )
    : [];
  const author = { username: user.username, avatarUrl: user.avatarUrl };
  return rows.map(({ isAnonymous, ...row }) => ({
    ...row,
    emojiTags: row.emojiTags ?? [],
    author: isAnonymous ? null : author,
    helpful: 0,
    photos: images.filter((i) => i.reviewId === row.id).map((i) => i.url),
  }));
}

/**
 * A person's profile, or null when the username is unknown. Only what the map shows is listed:
 * active places, and their active reviews of active places. Anonymous reviews appear only in
 * the person's own view (`own`), without their name, as on the place page.
 */
export async function getProfile(
  username: string,
  { own = false } = {},
): Promise<Profile | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (!user) return null;

  const [placeRows, reviewList] = await Promise.all([
    placesBy(user.id),
    reviewsBy(user, own),
  ]);
  return {
    username: user.username,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    places: placeRows.map((row) => ({
      ...row,
      rating: row.rating === null ? null : Number(row.rating),
    })),
    reviews: reviewList,
    averageGiven: reviewList.length
      ? reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewList.length
      : null,
  };
}
