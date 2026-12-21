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

// Sample places and demo accounts in a real database show to every visitor, so loading them takes a deliberate yes.
if (process.env.ALLOW_SAMPLE_DATA !== "true") {
  console.error(
    "Refusing to add sample places to a real database. Set ALLOW_SAMPLE_DATA=true if this database is only for demos.",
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
