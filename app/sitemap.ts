import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { areaSlug } from "@/lib/areas";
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
    .select({ id: places.id, area: places.area, createdAt: places.createdAt })
    .from(places)
    .where(eq(places.status, "active"));
  const active = new Set(rows.map((row) => row.area));
  const paths = [
    "",
    "/privacy",
    ...AREAS.filter((area) => active.has(area)).map(
      (area) => `/areas/${areaSlug(area)}`,
    ),
    ...rows.map((row) => `/places/${row.id}`),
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
