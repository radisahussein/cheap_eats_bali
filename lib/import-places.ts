import * as z from "zod/mini";
import type { Db } from "./db";
import { places } from "./db/schema";
import { placeSlugBase } from "./slug";
import { placeSchema } from "./validations/place";

type ImportResult =
  | { ok: true; added: number; skipped: number }
  | { ok: false; problems: string[] };

// Strict, so a misspelled optional key (priceNote) is reported instead of silently dropped.
const importRowSchema = z.strictObject(placeSchema.shape);

function describeProblem(error: z.core.$ZodError): string {
  const fields = new Set<string>();
  for (const issue of error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) fields.add(`${key} (not a known field)`);
    } else if (issue.path.length === 0) {
      fields.add("the row (it must be an object)");
    } else {
      fields.add(String(issue.path[0]));
    }
  }
  return `check ${[...fields].join(", ")}.`;
}

/**
 * Adds real places from a JSON list, all or nothing: one bad row stops the whole import, and the new places go in as
 * one statement, so an error part-way never leaves a partial import. A place already there (same address segment) is
 * skipped, so running it twice adds nothing.
 */
export async function importPlaces(
  db: Db,
  input: unknown,
): Promise<ImportResult> {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, problems: ["The file must be a list of places."] };
  }
  const problems: string[] = [];
  const rows: { slug: string; row: z.infer<typeof placeSchema> }[] = [];
  const seen = new Set<string>();
  input.forEach((item, i) => {
    const parsed = importRowSchema.safeParse(item);
    if (!parsed.success) {
      problems.push(`Place ${i + 1}: ${describeProblem(parsed.error)}`);
      return;
    }
    const slug = placeSlugBase(parsed.data.name, parsed.data.area);
    if (seen.has(slug)) {
      problems.push(`Place ${i + 1}: ${parsed.data.name} appears twice.`);
      return;
    }
    seen.add(slug);
    rows.push({ slug, row: parsed.data });
  });
  if (problems.length > 0) return { ok: false, problems };

  const taken = new Set(
    (await db.select({ slug: places.slug }).from(places)).map((r) => r.slug),
  );
  const fresh = rows.filter(({ slug }) => !taken.has(slug));
  if (fresh.length > 0) {
    await db.insert(places).values(
      fresh.map(({ slug, row }) => ({
        ...row,
        slug,
        lat: String(row.lat),
        lng: String(row.lng),
        priceNotes: row.priceNotes || null,
      })),
    );
  }
  return { ok: true, added: fresh.length, skipped: rows.length - fresh.length };
}
