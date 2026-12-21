import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/json-ld";
import { PriceTag } from "@/components/place/price-tag";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { areaFromSlug } from "@/lib/areas";
import type { Locale } from "@/lib/constants";
import { env } from "@/lib/env";
import { listPlaces } from "@/lib/queries/places";
import { pageAlternates } from "@/lib/seo";
import { NO_FILTERS } from "@/lib/validations/place-filters";

type Params = Promise<{ locale: Locale; area: string }>;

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
    listPlaces({ ...NO_FILTERS, area }),
  ]);
  return {
    title: t("title", { area }),
    description: t("description", { area }),
    alternates: pageAlternates(locale, `/areas/${slug}`),
    // A page with nothing on it is not worth a search result.
    robots: places.length === 0 ? { index: false } : undefined,
  };
}

/** Cheap places in one area, as a page a search engine or a shared link can open without the map. */
export default async function AreaPage({ params }: { params: Params }) {
  const { locale, area: slug } = await params;
  const area = areaFromSlug(slug);
  if (!area) notFound();
  const [t, tPlace, places] = await Promise.all([
    getTranslations("areaPage"),
    getTranslations("place"),
    listPlaces({ ...NO_FILTERS, area }),
  ]);
  const site = env.NEXT_PUBLIC_SITE_URL;
  const placeUrl = (id: string) => `${site}/${locale}/places/${id}`;

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 pb-16 lg:px-8"
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("title", { area }),
          url: `${site}/${locale}/areas/${slug}`,
          inLanguage: locale,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: places.map((place, index) => ({
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "Restaurant",
                name: place.name,
                url: placeUrl(place.id),
                priceRange: tPlace(`priceShort.${place.priceRange}`),
                address: {
                  "@type": "PostalAddress",
                  addressLocality: area,
                  addressRegion: "Bali",
                  addressCountry: "ID",
                },
                geo: {
                  "@type": "GeoCoordinates",
                  latitude: place.lat,
                  longitude: place.lng,
                },
                ...(place.rating !== null && {
                  aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: place.rating,
                    reviewCount: place.reviewCount,
                  },
                }),
              },
            })),
          },
        }}
      />
      <h1 className="text-xl font-semibold tracking-[-0.005em]">
        {t("title", { area })}
      </h1>
      <p className="mt-3 max-w-[65ch] text-base text-muted">
        {t("intro", { area })}
      </p>
      {places.length === 0 ? (
        <p className="mt-8 text-base">{t("empty", { area })}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {places.map((place) => (
            <li key={place.id}>
              <Link
                href={`/places/${place.id}`}
                className="flex items-center gap-3 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">
                    {place.name}
                  </span>
                  <span className="block text-sm text-muted">
                    {tPlace(`category.${place.category}`)}
                  </span>
                </span>
                <PriceTag
                  range={place.priceRange}
                  label={tPlace(`priceShort.${place.priceRange}`)}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={`/?area=${encodeURIComponent(area)}`}
          className={buttonStyles.primary}
        >
          {t("seeOnMap", { area })}
        </Link>
        <Link href="/submit" className={buttonStyles.secondary}>
          {t("addPlace")}
        </Link>
      </div>
    </main>
  );
}
