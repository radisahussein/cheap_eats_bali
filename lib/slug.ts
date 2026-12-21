/** Lowercase letters and digits joined by single hyphens; accents are dropped to their base letter. */
export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** The readable address segment for a place: its name and area, as in warung-ayu-canggu. */
export const placeSlugBase = (name: string, area: string) =>
  slugify(`${name} ${area}`);

/** The first of base, base-2, base-3 and so on that is not taken yet. */
export function freeSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
