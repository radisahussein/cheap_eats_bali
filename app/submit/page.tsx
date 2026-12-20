import { preconnect } from "react-dom";
import { SubmitFlow } from "@/components/submit/submit-flow";
import { requireUser } from "@/lib/auth";
import { env, tileOrigin, usesCloudinary } from "@/lib/env";

/** Adding a place needs a signed-in person; the proxy redirects the rest, and this check backs it up. */
export default async function SubmitPage() {
  await requireUser();
  // The pin step opens on the map, so its tiles' connection opens while the scripts load.
  preconnect(tileOrigin(env.NEXT_PUBLIC_MAP_TILE_URL));
  return (
    <SubmitFlow
      tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
      attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
      geocoderUrl={env.NEXT_PUBLIC_GEOCODER_URL}
      photosEnabled={usesCloudinary}
    />
  );
}
