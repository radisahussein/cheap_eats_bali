import { readFileSync } from "node:fs";
import { db } from "@/lib/db";
import { usesSampleData } from "@/lib/env";
import { importPlaces } from "@/lib/import-places";

// The in-memory database resets on every start, so importing into it would be lost.
if (usesSampleData) {
  console.error("Set DATABASE_URL to the database that the live site uses.");
  process.exit(1);
}
const file = process.argv[2];
if (!file) {
  console.error("Usage: bun scripts/import-places.ts <places.json>");
  process.exit(1);
}

try {
  const result = await importPlaces(db, JSON.parse(readFileSync(file, "utf8")));
  if (!result.ok) {
    console.error(
      `Nothing was added:\n${result.problems.map((p) => `- ${p}`).join("\n")}`,
    );
    process.exit(1);
  }
  console.log(
    `Added ${result.added} places; ${result.skipped} were already there.`,
  );
} catch (error) {
  console.error(
    "Import failed:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
}
