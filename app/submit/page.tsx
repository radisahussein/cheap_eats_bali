import { SubmitFlow } from "@/components/submit/submit-flow";
import { requireUser } from "@/lib/auth";
import { env, usesCloudinary } from "@/lib/env";

/** Adding a place needs a signed-in person; the proxy redirects the rest, and this check backs it up. */
export default async function SubmitPage() {
  await requireUser();
  return (
    <SubmitFlow
      tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
      attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
      geocoderUrl={env.NEXT_PUBLIC_GEOCODER_URL}
      photosEnabled={usesCloudinary}
    />
  );
}
