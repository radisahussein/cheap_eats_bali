import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import type {
  Category,
  Cuisine,
  EmojiReaction,
  PlaceStatus,
  PlaceTag,
  PriceRange,
} from "../constants";
import { db } from "../db";
import {
  placeImages,
  placeReactions,
  places,
  placeTags,
  reviews,
  reviewVotes,
  users,
} from "../db/schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ReviewItem {
  id: string;
  rating: number;
  body: string | null;
  emojiTags: string[];
  createdAt: Date;
  /** Null for an anonymous review, so the name never leaves the server. */
  author: { username: string; avatarUrl: string | null } | null;
  helpful: number;
  photos: string[];
}

export interface PlaceDetail {
  id: string;
  slug: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  area: string;
  category: Category;
  priceRange: PriceRange;
  priceNotes: string | null;
  cuisineTags: Cuisine[];
  /** Removed places are never returned. */
  status: Exclude<PlaceStatus, "removed">;
  createdAt: Date;
  /** When the price range or list last changed: an admin's price edit, or else the day the place was added. */
  pricesUpdatedAt: Date;
  submitter: { username: string; avatarUrl: string | null } | null;
  rating: number | null;
  reviewCount: number;
  photos: { id: string; url: string }[];
  tags: { tag: PlaceTag; count: number }[];
  reactions: { emoji: EmojiReaction; count: number }[];
  /** Most helpful first, then newest. */
  reviews: ReviewItem[];
}

async function reviewItems(placeId: string): Promise<ReviewItem[]> {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      body: reviews.body,
      emojiTags: reviews.emojiTags,
      createdAt: reviews.createdAt,
      isAnonymous: reviews.isAnonymous,
      username: users.username,
      avatarUrl: users.avatarUrl,
      helpful: count(reviewVotes.id),
    })
    .from(reviews)
    .leftJoin(users, eq(users.id, reviews.userId))
    .leftJoin(reviewVotes, eq(reviewVotes.reviewId, reviews.id))
    .where(and(eq(reviews.placeId, placeId), eq(reviews.status, "active")))
    .groupBy(reviews.id, users.id)
    .orderBy(desc(count(reviewVotes.id)), desc(reviews.createdAt));
  const images =
    rows.length === 0
      ? []
      : await db
          .select({ reviewId: placeImages.reviewId, url: placeImages.url })
          .from(placeImages)
          .where(
            inArray(
              placeImages.reviewId,
              rows.map((row) => row.id),
            ),
          );
  return rows.map(({ username, avatarUrl, isAnonymous, ...row }) => ({
    ...row,
    emojiTags: row.emojiTags ?? [],
    author: username && !isAnonymous ? { username, avatarUrl } : null,
    photos: images.filter((i) => i.reviewId === row.id).map((i) => i.url),
  }));
}

/** What people added to the place besides reviews: its own photos, and tag and reaction counts. */
async function communityAdds(placeId: string) {
  const [photos, tags, reactions] = await Promise.all([
    db
      .select({ id: placeImages.id, url: placeImages.url })
      .from(placeImages)
      .where(
        and(eq(placeImages.placeId, placeId), isNull(placeImages.reviewId)),
      )
      .orderBy(placeImages.createdAt),
    db
      .select({ tag: placeTags.tag, count: count() })
      .from(placeTags)
      .where(eq(placeTags.placeId, placeId))
      .groupBy(placeTags.tag),
    db
      .select({ emoji: placeReactions.emoji, count: count() })
      .from(placeReactions)
      .where(eq(placeReactions.placeId, placeId))
      .groupBy(placeReactions.emoji),
  ]);
  return { photos, tags, reactions };
}

/** The place a /places/<ref> address names, whether ref is its slug or its old id address; null for none. */
export async function findPlaceByRef(ref: string) {
  const [row] = await db
    .select({ id: places.id, slug: places.slug })
    .from(places)
    .where(UUID.test(ref) ? eq(places.id, ref) : eq(places.slug, ref))
    .limit(1);
  return row ?? null;
}

/** Everything the place page shows; null when the place is missing or removed. */
export async function getPlaceDetail(id: string): Promise<PlaceDetail | null> {
  const [row] = await db
    .select({
      place: places,
      submitter: users.username,
      submitterAvatar: users.avatarUrl,
    })
    .from(places)
    .leftJoin(users, eq(users.id, places.submittedBy))
    .where(eq(places.id, id))
    .limit(1);
  if (!row) return null;
  const { place } = row;
  const { status } = place;
  if (status === "removed") return null;
  const [reviewList, { photos, tags, reactions }] = await Promise.all([
    reviewItems(id),
    communityAdds(id),
  ]);
  const ratingSum = reviewList.reduce((sum, r) => sum + r.rating, 0);
  return {
    id: place.id,
    slug: place.slug,
    name: place.name,
    description: place.description,
    lat: Number(place.lat),
    lng: Number(place.lng),
    area: place.area,
    category: place.category,
    priceRange: place.priceRange,
    priceNotes: place.priceNotes,
    cuisineTags: (place.cuisineTags ?? []) as Cuisine[],
    status,
    createdAt: place.createdAt,
    pricesUpdatedAt: place.pricesUpdatedAt ?? place.createdAt,
    submitter: row.submitter
      ? { username: row.submitter, avatarUrl: row.submitterAvatar }
      : null,
    rating: reviewList.length > 0 ? ratingSum / reviewList.length : null,
    reviewCount: reviewList.length,
    photos,
    tags,
    reactions,
    reviews: reviewList,
  };
}
