import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { OG_SIZE, ogCard } from "@/lib/og-card";
import { getPlaceDetail } from "@/lib/queries/place-detail";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Cheap Eats Bali";

/** A place with no photo still gets a link preview: its name, area and price range. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const uuid = z.uuid().safeParse(id);
  const place = uuid.success ? await getPlaceDetail(uuid.data) : null;
  const t = await getTranslations({ locale, namespace: "place" });
  if (place?.status !== "active")
    return ogCard({ title: "Cheap Eats Bali", line: "" });
  return ogCard({
    title: place.name,
    line: `${place.area} · ${t(`priceFull.${place.priceRange}`)}`,
  });
}
