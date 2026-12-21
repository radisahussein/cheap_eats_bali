import type { Category, PlaceTag, PriceRange } from "../../constants";
import { freeSlug, placeSlugBase } from "../../slug";
import type { Db } from "..";
import { placeReactions, places, placeTags, reviews, users } from "../schema";
import { NORTH_PLACES } from "./places-north";
import { SOUTH_PLACES } from "./places-south";

export interface SeedPlace {
  name: string;
  area: string;
  category: Category;
  priceRange: PriceRange;
  lat: number;
  lng: number;
  description: string;
  priceNotes: string;
  cuisineTags: string[];
  /** One rating per reviewer, each from a different demo user. */
  ratings: number[];
  tags: PlaceTag[];
}

const DEMO_USERNAMES = ["ayu", "komang", "wayan", "putu", "rizky"] as const;

const REVIEW_BODIES: Record<number, (string | null)[]> = {
  5: [
    "Enak banget, pasti balik lagi.",
    "Bumbunya pas dan porsinya besar. Worth it.",
    "Best value meal I've had this month. The sambal is the real deal.",
    null,
    "Langganan sejak kuliah, rasanya tidak pernah berubah.",
  ],
  4: [
    "Rasanya enak, cuma tempatnya agak sempit.",
    "Good food for the price. It gets busy at lunch.",
    null,
    "Porsinya cukup, harganya masuk akal. Parkirnya agak susah.",
    "Pelayanannya ramah dan makanannya keluar cepat.",
  ],
  3: [
    "Biasa aja, tapi harganya murah.",
    "Fine for a quick meal, nothing special.",
    "Rasanya lumayan, tapi tunggunya lama.",
  ],
};

const REACTION_FOR_RATING: Record<
  number,
  (typeof placeReactions.$inferInsert)["emoji"]
> = {
  5: "🔥",
  4: "👍",
  3: "😐",
};

/** Fixed ids keep the sample data identical in every process and every run; 5eed marks them as seed rows. */
const seedId = (kind: number, n: number) =>
  `5eed${kind.toString(16).padStart(4, "0")}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

const day = (base: string, days: number) =>
  new Date(Date.parse(base) + days * 86_400_000);

function buildUsers() {
  const regular = DEMO_USERNAMES.map((name, i) => ({
    id: seedId(1, i + 1),
    clerkId: `demo:${name}`,
    username: `${name}_demo`,
    role: "user" as const,
    createdAt: day("2026-08-01T02:00:00Z", i * 3),
  }));
  const admin = {
    id: seedId(1, 99),
    clerkId: "demo:admin",
    username: "admin_demo",
    role: "admin" as const,
    createdAt: day("2026-07-20T02:00:00Z", 0),
  };
  return [admin, ...regular];
}

interface SeedReviewer {
  rating: number;
  k: number;
  userId: string;
  at: Date;
}

/** Each reviewer reacts to their rating; rated 4 or more, the first reviewer of a very cheap place adds 💯 and the second reviewer 🍽️. */
function reactionsFor(
  place: SeedPlace,
  i: number,
  placeId: string,
  reviewers: SeedReviewer[],
) {
  return reviewers.flatMap(({ rating, k, userId, at }) => {
    const emojis = [REACTION_FOR_RATING[rating]];
    if (k === 0 && rating >= 4 && place.priceRange === "<20k")
      emojis.push("💯");
    if (k === 1 && rating >= 4) emojis.push("🍽️");
    return emojis.map((emoji, e) => ({
      id: seedId(4, i * 100 + k * 10 + e),
      placeId,
      userId,
      emoji,
      ipHash: `seed:${userId}`,
      createdAt: at,
    }));
  });
}

function buildPlace(place: SeedPlace, i: number, userIds: string[]) {
  const id = seedId(2, i + 1);
  const createdAt = day("2026-09-01T04:00:00Z", i * 2);
  const reviewers = place.ratings.map((rating, k) => ({
    rating,
    k,
    userId: userIds[(i + k) % userIds.length],
    at: day(createdAt.toISOString(), (k + 1) * 3),
  }));
  const reviewRows = reviewers.map(({ rating, k, userId, at }) => {
    const bodies = REVIEW_BODIES[rating];
    return {
      id: seedId(3, i * 10 + k),
      placeId: id,
      userId,
      rating,
      body: bodies[(i + k) % bodies.length],
      createdAt: at,
    };
  });
  const reactionRows = reactionsFor(place, i, id, reviewers);
  // The first tag comes from every reviewer, the rest from one, so tag counts differ.
  const tagRows = place.tags.flatMap((tag, j) =>
    reviewers
      .filter(({ k }) => j === 0 || k === j % reviewers.length)
      .map(({ k, userId, at }) => ({
        id: seedId(5, i * 100 + j * 10 + k),
        placeId: id,
        userId,
        tag,
        createdAt: at,
      })),
  );
  const { ratings: _, tags: __, ...fields } = place;
  const placeRow = {
    ...fields,
    id,
    lat: String(place.lat),
    lng: String(place.lng),
    submittedBy: userIds[i % userIds.length],
    createdAt,
  };
  return { placeRow, reviewRows, reactionRows, tagRows };
}

/** The sample data as rows, built the same way on every call. */
export function buildSeed() {
  const seedUsers = buildUsers();
  const reviewerIds = seedUsers
    .filter((u) => u.role === "user")
    .map((u) => u.id);
  const built = [...SOUTH_PLACES, ...NORTH_PLACES].map((place, i) =>
    buildPlace(place, i, reviewerIds),
  );
  const taken = new Set<string>();
  const placeRows = built.map(({ placeRow }) => {
    const slug = freeSlug(placeSlugBase(placeRow.name, placeRow.area), taken);
    taken.add(slug);
    return { ...placeRow, slug };
  });
  return {
    users: seedUsers,
    places: placeRows,
    reviews: built.flatMap((b) => b.reviewRows),
    reactions: built.flatMap((b) => b.reactionRows),
    tags: built.flatMap((b) => b.tagRows),
  };
}

/** Inserts the sample data; rows that already exist are left alone, so it is safe to run twice. */
export async function seed(db: Db) {
  const data = buildSeed();
  await db.insert(users).values(data.users).onConflictDoNothing();
  await db.insert(places).values(data.places).onConflictDoNothing();
  await db.insert(reviews).values(data.reviews).onConflictDoNothing();
  await db.insert(placeReactions).values(data.reactions).onConflictDoNothing();
  await db.insert(placeTags).values(data.tags).onConflictDoNothing();
  return data;
}
