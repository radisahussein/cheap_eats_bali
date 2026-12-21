import { and, eq } from "drizzle-orm";
import type { Db } from "./db";
import { places } from "./db/schema";
import { freeSlug, placeSlugBase } from "./slug";
import { placeSchema } from "./validations/place";

type ImportResult =
  | { ok: true; added: number; skipped: number }
  | { ok: false; problems: string[] };

/**
 * Adds real places from a JSON list, all or nothing: one bad row stops the whole import, so a half-checked file never
 * reaches the live map. A place already there (same name in the same area) is skipped, so running it twice adds nothing.
 */
export async function importPlaces(
  db: Db,
  input: unknown,
): Promise<ImportResult> {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, problems: ["The file must be a list of places."] };
  }
  const problems: string[] = [];
  const rows: ReturnType<typeof placeSchema.parse>[] = [];
  const seen = new Set<string>();
  input.forEach((item, i) => {
    const parsed = placeSchema.safeParse(item);
    if (!parsed.success) {
      const fields = [...new Set(parsed.error.issues.map((x) => x.path[0]))];
      problems.push(`Place ${i + 1}: check ${fields.join(", ")}.`);
      return;
    }
    const key = placeSlugBase(parsed.data.name, parsed.data.area);
    if (seen.has(key)) {
      problems.push(`Place ${i + 1}: ${parsed.data.name} appears twice.`);
      return;
    }
    seen.add(key);
    rows.push(parsed.data);
  });
  if (problems.length > 0) return { ok: false, problems };

  let added = 0;
  let skipped = 0;
  const taken = new Set(
    (await db.select({ slug: places.slug }).from(places)).map((r) => r.slug),
  );
  for (const row of rows) {
    const existing = await db
      .select({ id: places.id })
      .from(places)
      .where(and(eq(places.name, row.name), eq(places.area, row.area)))
      .limit(1);
    if (existing.length > 0) {
      skipped += 1;
      continue;
    }
    const slug = freeSlug(placeSlugBase(row.name, row.area), taken);
    taken.add(slug);
    await db.insert(places).values({
      ...row,
      slug,
      lat: String(row.lat),
      lng: String(row.lng),
      priceNotes: row.priceNotes || null,
    });
    added += 1;
  }
  return { ok: true, added, skipped };
}
