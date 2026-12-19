import { eq, ne } from "drizzle-orm";
import { db } from "../db";
import { flags, places, reviews, users } from "../db/schema";

/** The counts on the admin page's stats line. Removed places and reviews do not count. */
export async function getAdminStats() {
  const [placeCount, reviewCount, userCount, reportCount] = await Promise.all([
    db.$count(places, ne(places.status, "removed")),
    db.$count(reviews, ne(reviews.status, "removed")),
    db.$count(users),
    db.$count(flags, eq(flags.resolved, false)),
  ]);
  return {
    places: placeCount,
    reviews: reviewCount,
    users: userCount,
    reports: reportCount,
  };
}
