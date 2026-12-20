import { cookies } from "next/headers";
import { preconnect } from "react-dom";
import { MapScreen } from "@/components/map/map-screen";
import { INTRO_COOKIE } from "@/lib/constants";
import { env, tileOrigin } from "@/lib/env";
import { listAreas, listPlaces } from "@/lib/queries/places";
import { parsePlaceFilters } from "@/lib/validations/place-filters";

/** The map: the places matching the URL's filters, best first, with the first-visit opening. */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The tiles are the largest paint on the map, so their connection opens while the scripts load.
  preconnect(tileOrigin(env.NEXT_PUBLIC_MAP_TILE_URL));
  const filters = parsePlaceFilters(await searchParams);
  const [places, areas, cookieStore] = await Promise.all([
    listPlaces(filters),
    listAreas(),
    cookies(),
  ]);
  return (
    <MapScreen
      places={places}
      areas={areas}
      tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
      attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
      firstVisit={!cookieStore.has(INTRO_COOKIE)}
    />
  );
}
