import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/json-ld";
import { TrackOnMount } from "@/components/track-on-mount";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { areaJsonLd } from "@/lib/area-json-ld";
import { areaFromSlug, MIN_INDEXED_PLACES } from "@/lib/areas";
import type { Locale } from "@/lib/constants";
import { env } from "@/lib/env";
import { type AreaPlace, getAreaPlaces } from "@/lib/queries/area-places";
import { openGraphBase, pageAlternates } from "@/lib/seo";
import { AreaBody, PRICE_CHIPS } from "./area-parts";

type Params = Promise<{ locale: Locale; area: string }>;
type Search = Promise<{ price?: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, area: slug } = await params;
  const area = areaFromSlug(slug);
  if (!area) return {};
  const [t, places] = await Promise.all([
    getTranslations({ locale, namespace: "areaPage" }),
    getAreaPlaces(area),
  ]);
  const title = t("title", { area });
  const description = t("description", { area });
  return {
    title,
    description,
    alternates: pageAlternates(locale, `/areas/${slug}`),
    openGraph: { ...openGraphBase(locale), title, description },
    // A thin page is not worth a search result; the sitemap applies the same rule. The key is left out otherwise:
    // Next copies a key set to undefined over the layout's own robots rule, which keeps sample-data copies unindexed.
    ...(places.length < MIN_INDEXED_PLACES && { robots: { index: false } }),
  };
}

/** Cheap places in one area, as a page a search engine or a shared link can open without the map. */
export default async function AreaPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ locale, area: slug }, { price }] = await Promise.all([
    params,
    searchParams,
  ]);
  const area = areaFromSlug(slug);
  if (!area) notFound();
  const [t, all] = await Promise.all([
    getTranslations("areaPage"),
    getAreaPlaces(area),
  ]);
  const chip = PRICE_CHIPS.find((item) => item.value === price);
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 pb-16 lg:px-8"
    >
      <JsonLd data={await areaJsonLdFor(locale, slug, area, all)} />
      <TrackOnMount
        event="area_page_viewed"
        props={{ area, language: locale }}
      />
      <h1 className="text-xl font-semibold tracking-[-0.005em]">
        {t("title", { area })}
      </h1>
      <p className="mt-3 max-w-[65ch] text-base text-muted">
        {t("intro", { area })}
      </p>
      {all.length === 0 ? (
        <p className="mt-8 text-base">{t("empty", { area })}</p>
      ) : (
        <AreaBody all={all} chip={chip} slug={slug} locale={locale} />
      )}
      <AreaLinks area={area} />
    </main>
  );
}

async function areaJsonLdFor(
  locale: Locale,
  slug: string,
  area: string,
  places: AreaPlace[],
) {
  const [t, tPlace] = await Promise.all([
    getTranslations("areaPage"),
    getTranslations("place"),
  ]);
  return areaJsonLd({
    area,
    title: t("title", { area }),
    locale,
    site: env.NEXT_PUBLIC_SITE_URL,
    slug,
    places,
    priceLabel: (place) => tPlace(`priceShort.${place.priceRange}`),
  });
}

async function AreaLinks({ area }: { area: string }) {
  const t = await getTranslations("areaPage");
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link
        href={`/map?area=${encodeURIComponent(area)}`}
        className={buttonStyles.primary}
      >
        {t("seeOnMap", { area })}
      </Link>
      <Link href="/submit" prefetch={false} className={buttonStyles.secondary}>
        {t("addPlace")}
      </Link>
    </div>
  );
}
