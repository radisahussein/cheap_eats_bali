import { cookies } from "next/headers";
import { MapScreen } from "@/components/map/map-screen";
import { INTRO_COOKIE } from "@/lib/constants";
import { env } from "@/lib/env";
import { listAreas, listPlaces } from "@/lib/queries/places";
import { parsePlaceFilters } from "@/lib/validations/place-filters";

/** The map: the places matching the URL's filters, best first, with the first-visit opening. */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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
