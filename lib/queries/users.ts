import { and, asc, eq, like } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";
import { serverTrack } from "../server-analytics";

export type AppUser = typeof users.$inferSelect;

/** Seeded demo accounts carry this Clerk-id prefix; real Clerk ids start with user_. */
const DEMO_CLERK_ID = "demo:%";

export async function findUserByClerkId(clerkId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);
  return user ?? null;
}

/** Creates or refreshes the app's copy of a Clerk account; safe to repeat. */
export async function upsertClerkUser(account: {
  clerkId: string;
  username: string | null;
  avatarUrl: string | null;
}) {
  const fields = {
    username: account.username ?? `user_${account.clerkId.slice(-8)}`,
    avatarUrl: account.avatarUrl,
  };
  const [created] = await db
    .insert(users)
    .values({ clerkId: account.clerkId, ...fields })
    .onConflictDoNothing({ target: users.clerkId })
    .returning();
  if (created) {
    // The first sighting of the account, whether from Clerk's webhook or the first visit, counts once.
    serverTrack(created.id, "signed_up");
    return created;
  }
  const [user] = await db
    .update(users)
    .set(fields)
    .where(eq(users.clerkId, account.clerkId))
    .returning();
  return user;
}

export async function deleteClerkUser(clerkId: string) {
  await db.delete(users).where(eq(users.clerkId, clerkId));
}

export async function listDemoUsers() {
  return db
    .select()
    .from(users)
    .where(like(users.clerkId, DEMO_CLERK_ID))
    .orderBy(asc(users.role), asc(users.username));
}

export async function findDemoUser(id: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), like(users.clerkId, DEMO_CLERK_ID)))
    .limit(1);
  return user ?? null;
}
