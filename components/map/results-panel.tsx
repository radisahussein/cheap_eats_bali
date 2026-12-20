"use client";

import { LoaderCircle, Map as MapIcon, Plus, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { usePlaceText } from "@/components/place/use-place-text";
import { buttonStyles } from "@/components/ui/styles";
import type { MapPlace } from "@/lib/queries/places";
import { NO_FILTERS, type PlaceFilters } from "@/lib/validations/place-filters";
import { usePlaceFilters } from "./filters-context";
import { PlaceRow } from "./place-row";
import { FLICK_SPEED, useSheetDrag } from "./use-sheet-drag";

export type SheetMode = "peek" | "list";

/** The peek sheet shows this much: the grab bar and the summary row (88px in the sheet's CSS too). */
const PEEK_HEIGHT = 88;

/**
 * The results: a bottom sheet on phones (peek or list) and the left panel on desktop. It is the
 * accessible alternative to the map, listing the same places in rank order.
 */
export function ResultsPanel({
  places,
  resultCount,
  mode,
  instant,
  covered,
  selectedId,
  highlightedId,
  distanceOf,
  onModeChange,
  onSelect,
  onHighlight,
}: {
  /** The places in view, or every search result while searching. */
  places: MapPlace[];
  /** Every place that matches the filters, in view or not. */
  resultCount: number;
  mode: SheetMode;
  /** True when the last mode change should skip its slide, as Escape does. */
  instant: boolean;
  /** True while a place is open on top of the list. */
  covered: boolean;
  selectedId: string | null;
  highlightedId: string | null;
  distanceOf: (place: MapPlace) => string | null;
  onModeChange: (mode: SheetMode) => void;
  onSelect: (id: string) => void;
  onHighlight: (id: string | null) => void;
}) {
  const t = useTranslations("home");
  // The heading and empty state describe the places on screen, so they follow the address.
  const { committed, pending } = usePlaceFilters();
  const { sheet, y, handle } = useSheetDrag<HTMLElement>(
    (height) => height - PEEK_HEIGHT,
    ({ offset, velocity, height }) => {
      const flick = Math.abs(velocity) > FLICK_SPEED;
      const open = flick ? velocity < 0 : offset < (height - PEEK_HEIGHT) / 2;
      onModeChange(open ? "list" : "peek");
    },
  );
  const expanded = mode === "list";
  const heading = committed.q
    ? t("searchResults", { count: places.length, query: committed.q })
    : t("placesInView", { count: places.length });

  return (
    <motion.section
      ref={sheet}
      style={{ y }}
      aria-labelledby="results-heading"
      aria-busy={pending}
      inert={covered}
      data-mode={covered ? "hidden" : mode}
      data-instant={instant || undefined}
      className="group absolute inset-x-0 top-[60px] bottom-0 z-[1100] flex flex-col rounded-t-lg bg-surface shadow-sheet transition-[translate] duration-(--dur-sheet-in) ease-(--ease-drawer) data-instant:transition-none motion-reduce:transition-none max-lg:data-[mode=hidden]:translate-y-full max-lg:data-[mode=peek]:translate-y-[calc(100%-88px-env(safe-area-inset-bottom))] lg:static lg:z-auto lg:col-start-1 lg:row-start-2 lg:min-h-0 lg:rounded-none lg:border-r lg:border-line lg:shadow-none"
    >
      <div {...handle} className="shrink-0 max-lg:touch-none">
        <div
          aria-hidden="true"
          className="mx-auto mt-2 mb-2 h-1 w-9 rounded-full bg-line-strong/60 lg:hidden"
        />
        <div className="flex min-h-17 items-center gap-3 px-4 pb-3 lg:px-5 lg:pt-5">
          <div className="min-w-0 flex-1">
            <h1
              id="results-heading"
              // The skip link before the map lands here, and opens the list on phones.
              tabIndex={-1}
              onFocus={(event) => {
                if (event.target === event.currentTarget) onModeChange("list");
              }}
              className="flex items-center gap-2 text-md font-semibold tracking-[-0.005em] tabular lg:text-lg"
            >
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="results-list"
                onClick={() => onModeChange(expanded ? "peek" : "list")}
                className="min-w-0 text-left lg:hidden"
              >
                {heading}
              </button>
              <span className="max-lg:hidden">{heading}</span>
              {pending && (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 shrink-0 animate-spin text-muted motion-reduce:animate-[spin_2s_linear_infinite]"
                />
              )}
            </h1>
            {places.length > 0 && (
              <p className="text-sm text-muted">
                <span className="lg:hidden">{t("sortShort")}</span>
                <span className="max-lg:hidden">{t("sort")}</span>
              </p>
            )}
          </div>
          {expanded ? (
            <button
              type="button"
              onClick={() => onModeChange("peek")}
              className={`${buttonStyles.secondary} h-9 px-3 lg:hidden`}
            >
              <MapIcon aria-hidden="true" />
              {t("showMap")}
            </button>
          ) : (
            <Link
              href="/submit"
              className={`${buttonStyles.secondary} h-9 px-3 lg:hidden`}
            >
              <Plus aria-hidden="true" />
              {t("add")}
            </Link>
          )}
        </div>
      </div>

      <div
        id="results-list"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line transition-[visibility] duration-(--dur-sheet-in) group-data-instant:transition-none max-lg:group-data-[mode=hidden]:invisible max-lg:group-data-[mode=peek]:invisible"
      >
        {resultCount === 0 ? (
          <EmptyState filters={committed} />
        ) : (
          <ul aria-labelledby="results-heading">
            {places.map((place) => (
              <PlaceRow
                key={place.id}
                place={place}
                distance={distanceOf(place)}
                selected={place.id === selectedId}
                highlighted={place.id === highlightedId}
                onSelect={onSelect}
                onHighlight={onHighlight}
              />
            ))}
            <li className="px-4 py-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] lg:px-5">
              <Link
                href="/submit"
                className="text-base text-brand-text underline"
              >
                {t("missingPlace")}
              </Link>
            </li>
          </ul>
        )}
      </div>
    </motion.section>
  );
}

/** Each empty result teaches the next step: add a place, widen the search, or drop a filter. */
function EmptyState({ filters }: { filters: PlaceFilters }) {
  const t = useTranslations("home");
  const tNav = useTranslations("nav");
  const chips = useActiveFilterChips(filters);
  const addPlace = (
    <Link href="/submit" className={`${buttonStyles.primary} mt-5`}>
      <Plus aria-hidden="true" />
      {tNav("addPlace")}
    </Link>
  );

  if (filters.q) {
    return (
      <div className="px-4 py-5 lg:px-5">
        <p className="text-md font-semibold">
          {t("noSearchTitle", { query: filters.q })}
        </p>
        <p className="mt-1 text-base text-muted">{t("noSearchBody")}</p>
        {addPlace}
      </div>
    );
  }
  if (chips.length === 0) {
    return (
      <div className="px-4 py-5 lg:px-5">
        <p className="text-md font-semibold">{t("emptyTitle")}</p>
        <p className="mt-1 text-base text-muted">{t("emptyBody")}</p>
        {addPlace}
      </div>
    );
  }
  return <NoMatch chips={chips} />;
}

interface FilterChip {
  key: string;
  label: string;
  without: PlaceFilters;
}

function NoMatch({ chips }: { chips: FilterChip[] }) {
  const t = useTranslations("home");
  const { apply } = usePlaceFilters();
  return (
    <div className="px-4 py-5 lg:px-5">
      <p className="text-md font-semibold">{t("noMatchTitle")}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li key={chip.key}>
            <button
              type="button"
              aria-label={t("removeFilter", { name: chip.label })}
              onClick={() => apply(chip.without)}
              className="pressable flex h-9 items-center gap-1.5 rounded-full border border-brand bg-brand-tint pr-2.5 pl-3.5 text-[15px] font-medium text-brand-tint-text hover:bg-brand-tint/70"
            >
              {chip.label}
              <X aria-hidden="true" className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => apply(NO_FILTERS)}
        className={`${buttonStyles.secondary} mt-5`}
      >
        {t("clearAllFilters")}
      </button>
    </div>
  );
}

function useActiveFilterChips(filters: PlaceFilters): FilterChip[] {
  const text = usePlaceText();
  const tFilters = useTranslations("filters");
  const format = useFormatter();
  const drop = <K extends "price" | "category" | "cuisine" | "tags">(
    key: K,
    value: PlaceFilters[K][number],
  ) => ({
    ...filters,
    [key]: (filters[key] as PlaceFilters[K][number][]).filter(
      (item) => item !== value,
    ),
  });
  return [
    ...filters.price.map((range) => ({
      key: `price-${range}`,
      label: text.priceFull(range),
      without: drop("price", range),
    })),
    ...filters.category.map((category) => ({
      key: `category-${category}`,
      label: text.category(category),
      without: drop("category", category),
    })),
    ...(filters.area
      ? [
          {
            key: "area",
            label: filters.area,
            without: { ...filters, area: undefined },
          },
        ]
      : []),
    ...(filters.minRating
      ? [
          {
            key: "min",
            label: `${tFilters("minRating")} ${format.number(filters.minRating)}+`,
            without: { ...filters, minRating: undefined },
          },
        ]
      : []),
    ...filters.cuisine.map((cuisine) => ({
      key: `cuisine-${cuisine}`,
      label: text.cuisine(cuisine),
      without: drop("cuisine", cuisine),
    })),
    ...filters.tags.map((tag) => ({
      key: `tag-${tag}`,
      label: text.tag(tag),
      without: drop("tags", tag),
    })),
  ];
}
