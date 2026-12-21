import { eq } from "drizzle-orm";
import type { Db } from "./db";
import { users } from "./db/schema";

/** Makes the person with this username an admin; false when nobody has it. A new live site has no admin, and only an admin can promote one. */
export async function makeAdmin(db: Db, username: string): Promise<boolean> {
  const updated = await db
    .update(users)
    .set({ role: "admin" })
    .where(eq(users.username, username))
    .returning({ id: users.id });
  return updated.length > 0;
}
