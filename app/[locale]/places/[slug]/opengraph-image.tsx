import { getTranslations } from "next-intl/server";
import { OG_SIZE, ogCard } from "@/lib/og-card";
import { findPlaceByRef, getPlaceDetail } from "@/lib/queries/place-detail";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Cheap Eats Bali";

/** A place with no photo still gets a link preview: its name, area and price range. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const found = await findPlaceByRef(slug);
  const place = found ? await getPlaceDetail(found.id) : null;
  const t = await getTranslations({ locale, namespace: "place" });
  if (place?.status !== "active")
    return ogCard({ title: "Cheap Eats Bali", line: "" });
  return ogCard({
    title: place.name,
    line: `${place.area} · ${t(`priceFull.${place.priceRange}`)}`,
  });
}
