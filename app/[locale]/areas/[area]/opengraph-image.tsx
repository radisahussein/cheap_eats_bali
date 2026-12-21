import { getTranslations } from "next-intl/server";
import { areaFromSlug } from "@/lib/areas";
import { OG_SIZE, ogCard } from "@/lib/og-card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Cheap Eats Bali";

/** The link-preview card for an area page: its title and what the page holds. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; area: string }>;
}) {
  const { locale, area: slug } = await params;
  const area = areaFromSlug(slug);
  const t = await getTranslations({ locale, namespace: "areaPage" });
  if (!area) return ogCard({ title: "Cheap Eats Bali", line: "" });
  return ogCard({ title: t("title", { area }), line: t("cardLine") });
}
