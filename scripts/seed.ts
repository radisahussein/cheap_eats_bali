import { db } from "@/lib/db";
import { seed } from "@/lib/db/seed";
import { usesSampleData } from "@/lib/env";

// Without DATABASE_URL the app seeds its own in-memory database on start,
// so this command is only for a real database such as Neon.
if (usesSampleData) {
  console.error(
    "DATABASE_URL is not set. The local database seeds itself when the app starts; set DATABASE_URL to seed a real database.",
  );
  process.exit(1);
}

try {
  await seed(db);
  console.log("Added the sample places, reviews and demo users.");
} catch (error) {
  console.error(
    "Seeding failed:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
}
