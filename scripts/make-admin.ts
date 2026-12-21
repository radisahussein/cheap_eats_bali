import { db } from "@/lib/db";
import { usesSampleData } from "@/lib/env";
import { makeAdmin } from "@/lib/make-admin";

if (usesSampleData) {
  console.error("Set DATABASE_URL to the database that the live site uses.");
  process.exit(1);
}
const username = process.argv[2];
if (!username) {
  console.error("Usage: bun scripts/make-admin.ts <username>");
  process.exit(1);
}

try {
  if (!(await makeAdmin(db, username))) {
    console.error(
      `Nobody has the username ${username}. Sign in on the live site once first, so your account exists.`,
    );
    process.exit(1);
  }
  console.log(`${username} is now an admin.`);
} catch (error) {
  console.error(
    "Could not make an admin:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
}
