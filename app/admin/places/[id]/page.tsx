import { notFound } from "next/navigation";
import { z } from "zod";
import { SubmitFlow } from "@/components/submit/submit-flow";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { getEditablePlace } from "@/lib/queries/admin";

/** An admin corrects any place with the same two steps people use to add one. */
export default async function EditPlacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const id = z.uuid().safeParse((await params).id);
  const place = id.success ? await getEditablePlace(id.data) : null;
  if (!place) notFound();
  return (
    <SubmitFlow
      tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
      attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
      geocoderUrl={env.NEXT_PUBLIC_GEOCODER_URL}
      photosEnabled={false}
      place={place}
    />
  );
}
