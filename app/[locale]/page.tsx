import { Compass, LocateFixed, MapPinPlus, Search } from "lucide-react";
import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PriceLadder } from "@/components/about/price-ladder";
import { RankingDemo } from "@/components/about/ranking-demo";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { areaSlug } from "@/lib/areas";
import { AREAS, type Locale } from "@/lib/constants";
import { getSiteCounts } from "@/lib/queries/places";
import { pageAlternates } from "@/lib/seo";

// What the map used to read at this address, so an old shared link still lands on the map.
const MAP_PARAMS = [
  "q",
  "price",
  "cat",
  "area",
  "min",
  "cuisine",
  "tag",
  "place",
  "intro",
] as const;

const sectionHeading =
  "font-display text-3xl uppercase leading-none lg:text-4xl";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  return { alternates: pageAlternates((await params).locale) };
}

/** Keeps the whole query, so a link with extra parameters such as utm_source still carries them to the map. */
function oldMapSearch(params: Record<string, string | string[] | undefined>) {
  if (!MAP_PARAMS.some((key) => key in params)) return null;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) search.append(key, item);
    }
  }
  return search.toString();
}

/** The front door: what the site is, a way into the map, and how it ranks. The map itself is at /map. */
export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const oldSearch = oldMapSearch(await searchParams);
  if (oldSearch !== null) {
    permanentRedirect(`/${locale}/map${oldSearch ? `?${oldSearch}` : ""}`);
  }
  const [t, opening, counts] = await Promise.all([
    getTranslations("landing"),
    getTranslations("opening"),
    getSiteCounts(),
  ]);
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 lg:px-8">
      <section className="pt-10 pb-10 lg:pt-16 lg:pb-14">
        <h1 className="max-w-[14ch] font-display text-6xl uppercase leading-[0.92] lg:text-8xl">
          {opening("headline")}
        </h1>
        <p className="mt-5 max-w-[56ch] text-lg text-muted">{t("hero.body")}</p>
        <search className="mt-7 max-w-xl">
          <form action={`/${locale}/map`} method="get" className="flex gap-2">
            <label htmlFor="home-search" className="sr-only">
              {t("hero.searchLabel")}
            </label>
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 left-3 size-5 text-muted lg:top-3"
              />
              <input
                id="home-search"
                name="q"
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={100}
                placeholder={t("hero.searchPlaceholder")}
                className="h-12 w-full rounded-md border-[1.5px] border-line-strong bg-surface pr-3 pl-10 text-base text-text placeholder:text-placeholder lg:h-11"
              />
            </div>
            <button type="submit" className={buttonStyles.primary}>
              {t("hero.search")}
            </button>
          </form>
        </search>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/map?near=1" className={buttonStyles.secondary}>
            <LocateFixed aria-hidden="true" />
            {opening("nearMe")}
          </Link>
          <Link href="/map" className={buttonStyles.secondary}>
            <Compass aria-hidden="true" />
            {opening("browse")}
          </Link>
        </div>
        <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
          <Stat value={counts.places} label={t("stats.places")} />
          <Stat value={counts.areas} label={t("stats.areas")} />
        </dl>
      </section>

      <section aria-labelledby="areas" className="py-8">
        <h2 id="areas" className={sectionHeading}>
          {t("areas.title")}
        </h2>
        <p className="mt-3 mb-5 max-w-[60ch] text-muted">{t("areas.intro")}</p>
        <ul className="flex flex-wrap gap-2">
          {AREAS.map((area) => (
            <li key={area}>
              <Link
                href={`/areas/${areaSlug(area)}`}
                className="inline-flex h-11 items-center rounded-full border-[1.5px] border-line-strong px-4 font-semibold text-brand-text hover:bg-brand-tint"
              >
                {area}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="py-8">
        <h2 id="how" className={sectionHeading}>
          {t("steps.title")}
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {(["one", "two", "three"] as const).map((step, index) => (
            <li
              key={step}
              className="rounded-lg border border-raised-border bg-surface-raised p-5 shadow-1"
            >
              <span
                aria-hidden="true"
                className="font-display text-4xl text-brand-text leading-none"
              >
                {index + 1}
              </span>
              <h3 className="mt-3 font-semibold">{t(`steps.${step}.title`)}</h3>
              <p className="mt-1 text-muted text-sm">
                {t(`steps.${step}.body`)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="ranking" className="py-8">
        <h2 id="ranking" className={sectionHeading}>
          {t("ranking.title")}
        </h2>
        <p className="mt-3 mb-6 max-w-[65ch] text-muted">
          {t("ranking.intro")}
        </p>
        <RankingDemo />
      </section>

      <section aria-labelledby="prices" className="py-8">
        <h2 id="prices" className={sectionHeading}>
          {t("prices.title")}
        </h2>
        <div className="mt-6">
          <PriceLadder />
        </div>
      </section>

      <section
        aria-labelledby="add"
        className="mt-8 grid gap-6 rounded-lg bg-band p-6 text-on-band lg:grid-cols-2 lg:p-10"
      >
        <div>
          <h2 id="add" className={sectionHeading}>
            {t("cta.title")}
          </h2>
          <p className="mt-3 text-on-band-muted">{t("cta.body")}</p>
        </div>
        <div className="flex flex-col justify-center gap-3">
          <Link href="/submit" prefetch={false} className={buttonStyles.onBand}>
            <MapPinPlus aria-hidden="true" />
            {t("cta.add")}
          </Link>
          <Link href="/about" className="text-center font-semibold underline">
            {t("cta.more")}
          </Link>
        </div>
      </section>
    </main>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-muted text-sm uppercase tracking-wide">
        {label}
      </dt>
      <dd className="font-display text-5xl leading-none text-brand-text">
        {value}
      </dd>
    </div>
  );
}
