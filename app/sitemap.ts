import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { areaSlug, MIN_INDEXED_PLACES } from "@/lib/areas";
import { AREAS, LOCALES } from "@/lib/constants";
import { db } from "@/lib/db";
import { places } from "@/lib/db/schema";
import { env, loadsSampleData } from "@/lib/env";

// Read per request: places come and go, and a build-time list would be stale on the day it deploys.
export const dynamic = "force-dynamic";

/** Every public page in both languages, each entry naming its translation so search engines pair them. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // A copy showing sample places is kept out of search engines, so it lists nothing.
  if (loadsSampleData) return [];
  const rows = await db
    .select({ slug: places.slug, area: places.area })
    .from(places)
    .where(eq(places.status, "active"));
  const perArea = Map.groupBy(rows, (row) => row.area);
  const paths = [
    "",
    "/map",
    "/about",
    "/privacy",
    // The same rule as the area page's noindex, so the sitemap never lists a page that asks not to be indexed.
    ...AREAS.filter(
      (area) => (perArea.get(area)?.length ?? 0) >= MIN_INDEXED_PLACES,
    ).map((area) => `/areas/${areaSlug(area)}`),
    ...rows.map((row) => `/places/${row.slug}`),
  ];
  const url = (locale: string, path: string) =>
    `${env.NEXT_PUBLIC_SITE_URL}/${locale}${path}`;
  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: url(locale, path),
      alternates: {
        languages: Object.fromEntries(
          LOCALES.map((code) => [code, url(code, path)]),
        ),
      },
    })),
  );
}
