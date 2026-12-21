import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/json-ld";
import { MiniMap } from "@/components/place/mini-map";
import { PriceTag } from "@/components/place/price-tag";
import { TrackOnMount } from "@/components/track-on-mount";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { areaJsonLd } from "@/lib/area-json-ld";
import { areaFromSlug, MIN_INDEXED_PLACES } from "@/lib/areas";
import type { Locale } from "@/lib/constants";
import { env } from "@/lib/env";
import { type AreaPlace, getAreaPlaces } from "@/lib/queries/area-places";
import { openGraphBase, pageAlternates } from "@/lib/seo";

type Params = Promise<{ locale: Locale; area: string }>;
type Search = Promise<{ price?: string }>;

/** The price chips: what the ?price= value is, and the price ranges it keeps. */
const PRICE_CHIPS = [
  { value: "lt20k", ranges: ["<20k"], label: "chipUnder20" },
  { value: "20-50k", ranges: ["20-50k"], label: "chip20to50" },
] as const;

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
    // A thin page is not worth a search result; the sitemap applies the same rule.
    robots: places.length < MIN_INDEXED_PLACES ? { index: false } : undefined,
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
  const [t, tPlace, all] = await Promise.all([
    getTranslations("areaPage"),
    getTranslations("place"),
    getAreaPlaces(area),
  ]);
  const chip = PRICE_CHIPS.find((item) => item.value === price);
  const shown = chip
    ? all.filter((place) =>
        (chip.ranges as readonly string[]).includes(place.priceRange),
      )
    : all;
  const priceLabel = (place: AreaPlace) =>
    tPlace(`priceShort.${place.priceRange}`);

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 pb-16 lg:px-8"
    >
      <JsonLd
        data={areaJsonLd({
          area,
          title: t("title", { area }),
          locale,
          site: env.NEXT_PUBLIC_SITE_URL,
          slug,
          places: all,
          priceLabel,
        })}
      />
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
        <AreaBody
          places={shown}
          all={all}
          active={chip?.value}
          slug={slug}
          locale={locale}
          priceLabel={priceLabel}
        />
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

async function AreaBody({
  places,
  all,
  active,
  slug,
  locale,
  priceLabel,
}: {
  places: AreaPlace[];
  all: AreaPlace[];
  active: string | undefined;
  slug: string;
  locale: Locale;
  priceLabel: (place: AreaPlace) => string;
}) {
  const [t, tPlace, tMap] = await Promise.all([
    getTranslations("areaPage"),
    getTranslations("place"),
    getTranslations("map"),
  ]);
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(Math.max(...all.map((place) => +place.updatedAt))));
  const chipStyle = (on: boolean) =>
    `inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium ${on ? "border-brand bg-brand-tint text-brand-text" : "border-line text-muted hover:bg-bg"}`;
  return (
    <>
      <nav aria-label={t("priceChips")} className="mt-6 flex flex-wrap gap-2">
        <Link
          href={`/areas/${slug}`}
          aria-current={active ? undefined : "true"}
          className={chipStyle(!active)}
        >
          {t("chipAll")}
        </Link>
        {PRICE_CHIPS.map((chip) => (
          <Link
            key={chip.value}
            href={`/areas/${slug}?price=${chip.value}`}
            aria-current={active === chip.value ? "true" : undefined}
            className={chipStyle(active === chip.value)}
          >
            {t(chip.label)}
          </Link>
        ))}
      </nav>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {places.map((place) => (
          <li key={place.id}>
            <Link
              href={`/places/${place.slug}`}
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
              <PriceTag range={place.priceRange} label={priceLabel(place)} />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        {t("updated", { date: updated })}
      </p>
      <MiniMap
        points={places.map((place) => ({
          lat: place.lat,
          lng: place.lng,
          priceRange: place.priceRange,
          label: priceLabel(place),
        }))}
        label={tMap("areaMap")}
        tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
        attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
        className="mt-6 h-56"
      />
    </>
  );
}
