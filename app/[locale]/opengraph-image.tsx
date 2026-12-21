import { getTranslations } from "next-intl/server";
import { OG_SIZE, ogCard } from "@/lib/og-card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Cheap Eats Bali";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const t = await getTranslations({
    locale: (await params).locale,
    namespace: "opening",
  });
  return ogCard({ title: t("headline"), line: t("browse") });
}
