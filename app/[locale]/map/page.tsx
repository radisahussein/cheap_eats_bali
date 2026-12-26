import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { preconnect } from "react-dom";
import { MapScreen } from "@/components/map/map-screen";
import { INTRO_COOKIE, type Locale } from "@/lib/constants";
import { env, tileOrigin } from "@/lib/env";
import { variantFor } from "@/lib/experiments";
import { listAreas, listPlaces } from "@/lib/queries/places";
import { pageAlternates } from "@/lib/seo";
import { parsePlaceFilters } from "@/lib/validations/place-filters";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  return {
    title: t("mapTitle"),
    description: t("mapDescription"),
    alternates: pageAlternates(locale, "/map"),
  };
}

/** The map: the places matching the URL's filters, best first, with the first-visit opening. */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The tiles are the largest paint on the map, so their connection opens while the scripts load.
  preconnect(tileOrigin(env.NEXT_PUBLIC_MAP_TILE_URL));
  const filters = parsePlaceFilters(await searchParams);
  const [places, areas, cookieStore, homeView] = await Promise.all([
    listPlaces(filters),
    listAreas(),
    cookies(),
    variantFor("homeView"),
  ]);
  return (
    <MapScreen
      places={places}
      areas={areas}
      tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
      attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
      listFirst={homeView === "list"}
      firstVisit={!cookieStore.has(INTRO_COOKIE)}
    />
  );
}
