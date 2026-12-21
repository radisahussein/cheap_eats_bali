import { getTranslations } from "next-intl/server";
import { MiniMap } from "@/components/place/mini-map";
import { PriceTag } from "@/components/place/price-tag";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/constants";
import { env } from "@/lib/env";
import type { AreaPlace } from "@/lib/queries/area-places";

/** The price chips: what the ?price= value is, and the price ranges it keeps. */
export const PRICE_CHIPS = [
  { value: "lt20k", ranges: ["<20k"], label: "chipUnder20" },
  { value: "20-50k", ranges: ["20-50k"], label: "chip20to50" },
] as const;

type Chip = (typeof PRICE_CHIPS)[number];

const chipStyle = (on: boolean) =>
  `inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium ${on ? "border-brand bg-brand-tint text-brand-text" : "border-line text-muted hover:bg-bg"}`;

/** The chips, the places they keep, when prices were last checked, and a map of those places. */
export async function AreaBody({
  all,
  chip,
  slug,
  locale,
}: {
  all: AreaPlace[];
  chip: Chip | undefined;
  slug: string;
  locale: Locale;
}) {
  const t = await getTranslations("areaPage");
  const places = chip
    ? all.filter((place) =>
        (chip.ranges as readonly string[]).includes(place.priceRange),
      )
    : all;
  return (
    <>
      <PriceChips active={chip?.value} slug={slug} />
      {places.length === 0 ? (
        <p className="mt-6 text-base">{t("noneAtPrice")}</p>
      ) : (
        <>
          <PlaceList places={places} />
          <Updated all={all} locale={locale} />
          <AreaMap places={places} />
        </>
      )}
    </>
  );
}

async function PriceChips({
  active,
  slug,
}: {
  active: string | undefined;
  slug: string;
}) {
  const t = await getTranslations("areaPage");
  return (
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
  );
}

async function PlaceList({ places }: { places: AreaPlace[] }) {
  const t = await getTranslations("place");
  return (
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
                {t(`category.${place.category}`)}
              </span>
            </span>
            <PriceTag
              range={place.priceRange}
              label={t(`priceShort.${place.priceRange}`)}
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Updated({ all, locale }: { all: AreaPlace[]; locale: Locale }) {
  const t = await getTranslations("areaPage");
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(Math.max(...all.map((place) => +place.updatedAt))));
  return <p className="mt-3 text-sm text-muted">{t("updated", { date })}</p>;
}

async function AreaMap({ places }: { places: AreaPlace[] }) {
  const [t, tPlace] = await Promise.all([
    getTranslations("map"),
    getTranslations("place"),
  ]);
  return (
    <MiniMap
      points={places.map((place) => ({
        lat: place.lat,
        lng: place.lng,
        priceRange: place.priceRange,
        label: tPlace(`priceShort.${place.priceRange}`),
      }))}
      label={t("areaMap")}
      tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
      attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
      className="mt-6 h-56"
    />
  );
}
