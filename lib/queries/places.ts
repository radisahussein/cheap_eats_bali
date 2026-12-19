import { eq } from "drizzle-orm";
import { db } from "../db";
import { places } from "../db/schema";

export function countActivePlaces() {
  return db.$count(places, eq(places.status, "active"));
}
