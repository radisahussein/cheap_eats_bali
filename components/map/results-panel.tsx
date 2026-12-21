"use client";

import type { LatLngBounds } from "leaflet";
import { LoaderCircle, Map as MapIcon, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { nearestFirst } from "@/lib/geo";
import type { MapPlace } from "@/lib/queries/places";
import { usePlaceFilters } from "./filters-context";
import type { UserLocation } from "./map-canvas";
import { type Highlight, PlaceRow } from "./place-row";
import { EmptyState } from "./results-empty";
import type { SelectPlace } from "./use-place-selection";
import { FLICK_SPEED, PHONE_LAYOUT, useSheetDrag } from "./use-sheet-drag";

type SheetMode = "peek" | "list";

/** The peek sheet shows this much: the grab bar and the summary row (88px in the sheet's CSS too). */
const PEEK_HEIGHT = 88;

/** Whether the phone's results sheet peeks or shows the list. */
export function useSheetMode(empty: boolean, listFirst = false) {
  const [mode, setMode] = useState<SheetMode>(listFirst ? "list" : "peek");
  // True when the last change skips its slide, as Escape does.
  const [instant, setInstant] = useState(false);
  const { searchesSent } = usePlaceFilters();
  const change = useCallback((next: SheetMode) => {
    setInstant(false);
    setMode(next);
  }, []);
  const collapse = useCallback(() => {
    setInstant(true);
    setMode("peek");
  }, []);
  // With nothing on the map, the list opens so its empty state can say what to do next.
  useEffect(() => {
    if (empty) change("list");
  }, [empty, change]);
  // A search sent from the keyboard opens the list, since the keyboard hid the map anyway.
  useEffect(() => {
    if (searchesSent > 0 && window.matchMedia(PHONE_LAYOUT).matches)
      change("list");
  }, [searchesSent, change]);
  return { mode, instant, change, collapse };
}

/** The list's places: every search result, or the places in view; nearest first once located. */
function useListed(
  places: MapPlace[],
  bounds: LatLngBounds | null,
  user: UserLocation | null,
) {
  const { committed } = usePlaceFilters();
  const searching = committed.q !== "";
  return useMemo(() => {
    const listed =
      searching || !bounds
        ? places
        : places.filter((place) => bounds.contains([place.lat, place.lng]));
    return user ? nearestFirst(user, listed) : listed;
  }, [places, bounds, searching, user]);
}

interface ResultsPanelProps {
  /** Every place that matches the filters, best first. */
  places: MapPlace[];
  /** The map's view once settled; the list shows what is inside it. */
  bounds: LatLngBounds | null;
  here: {
    user: UserLocation | null;
    distanceOf: (place: MapPlace) => string | null;
  };
  sheet: Sheet;
  /** True while a place is open on top of the list on phones. */
  covered: boolean;
  selectedId: string | null;
  highlight: Highlight;
  onSelect: SelectPlace;
}

/**
 * The results: a bottom sheet on phones (peek or list) and the left panel on desktop. It is the
 * accessible alternative to the map, listing the same places in rank order, or nearest first.
 */
export function ResultsPanel(props: ResultsPanelProps) {
  const { sheet: mode, here } = props;
  // The heading and empty state describe the places on screen, so they follow the address.
  const { committed, pending } = usePlaceFilters();
  const listed = useListed(props.places, props.bounds, here.user);
  const { sheet, handle, content } = useSheetDrag<HTMLElement>(
    (height) => height - PEEK_HEIGHT,
    ({ offset, velocity, height }) => {
      const flick = Math.abs(velocity) > FLICK_SPEED;
      const open = flick ? velocity < 0 : offset < (height - PEEK_HEIGHT) / 2;
      mode.change(open ? "list" : "peek");
    },
  );

  return (
    <section
      ref={sheet}
      aria-labelledby="results-heading"
      aria-busy={pending}
      data-mode={props.covered ? "hidden" : mode.mode}
      data-instant={mode.instant || undefined}
      className="group absolute inset-x-0 top-[60px] bottom-0 z-[1100] flex flex-col rounded-t-lg bg-surface shadow-sheet transition-[translate,visibility] duration-(--dur-sheet-in) ease-(--ease-drawer) data-instant:transition-none motion-reduce:transition-none max-lg:data-[mode=hidden]:invisible max-lg:data-[mode=hidden]:translate-y-full max-lg:data-[mode=peek]:translate-y-[calc(100%-88px-env(safe-area-inset-bottom))] lg:static lg:z-auto lg:col-start-1 lg:row-start-3 lg:min-h-0 lg:rounded-none lg:border-r lg:border-line lg:shadow-none"
    >
      <div {...handle} className="shrink-0 max-lg:touch-none">
        <div
          aria-hidden="true"
          className="mx-auto mt-2 mb-2 h-1 w-9 rounded-full bg-line-strong/60 lg:hidden"
        />
        <ResultsHeader
          count={listed.length}
          sheet={mode}
          sort={listed.length === 0 ? null : here.user ? "near" : "rank"}
        />
      </div>
      <div
        id="results-list"
        {...content}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line transition-[visibility] duration-(--dur-sheet-in) group-data-instant:transition-none max-lg:group-data-[mode=hidden]:invisible max-lg:group-data-[mode=peek]:invisible"
      >
        {props.places.length === 0 ? (
          <EmptyState filters={committed} />
        ) : (
          <ResultsList {...props} listed={listed} />
        )}
      </div>
    </section>
  );
}

function ResultsList({
  listed,
  here,
  selectedId,
  highlight,
  onSelect,
}: ResultsPanelProps & { listed: MapPlace[] }) {
  const t = useTranslations("home");
  return (
    <ul aria-labelledby="results-heading">
      {listed.map((place) => (
        <PlaceRow
          key={place.id}
          place={place}
          distance={here.distanceOf(place)}
          selected={place.id === selectedId}
          highlighted={place.id === highlight.id}
          onSelect={onSelect}
          onHighlight={highlight.set}
        />
      ))}
      <li className="px-4 py-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] lg:px-5">
        <Link
          href="/submit"
          prefetch={false}
          className="text-base text-brand-text underline"
        >
          {t("missingPlace")}
        </Link>
      </li>
    </ul>
  );
}

type Sheet = ReturnType<typeof useSheetMode>;

/** The count and order of what is listed; on phones it also opens and closes the list. */
function ResultsHeader({
  count,
  sheet,
  sort,
}: {
  count: number;
  sheet: Sheet;
  sort: "near" | "rank" | null;
}) {
  const t = useTranslations("home");
  return (
    <div className="flex min-h-17 items-center gap-3 px-4 pb-3 lg:px-5 lg:pt-5">
      <div className="min-w-0 flex-1">
        <ResultsHeading count={count} sheet={sheet} />
        {sort && (
          <p className="text-sm text-muted">
            <span className="lg:hidden">
              {t(sort === "near" ? "sortNearShort" : "sortShort")}
            </span>
            <span className="max-lg:hidden">
              {t(sort === "near" ? "sortNear" : "sort")}
            </span>
          </p>
        )}
      </div>
      {sheet.mode === "list" ? (
        <button
          type="button"
          onClick={() => sheet.change("peek")}
          className={`${buttonStyles.secondary} h-11 px-3 lg:hidden`}
        >
          <MapIcon aria-hidden="true" />
          {t("showMap")}
        </button>
      ) : (
        <Link
          href="/submit"
          prefetch={false}
          className={`${buttonStyles.secondary} h-11 px-3 lg:hidden`}
        >
          <Plus aria-hidden="true" />
          {t("add")}
        </Link>
      )}
    </div>
  );
}

/**
 * How many places are listed, and for which search. On phones it is the button that opens the
 * list, and while the list is closed it says so: "Show 18 results".
 */
function ResultsHeading({ count, sheet }: { count: number; sheet: Sheet }) {
  const t = useTranslations("home");
  const { committed, pending } = usePlaceFilters();
  const expanded = sheet.mode === "list";
  const query = committed.q;
  const heading = query
    ? t("searchResults", { count, query })
    : t("placesInView", { count });
  return (
    <h1
      id="results-heading"
      // The skip link before the map lands here, and opens the list on phones.
      tabIndex={-1}
      onFocus={(event) => {
        if (event.target === event.currentTarget) sheet.change("list");
      }}
      className="flex items-center gap-2 text-md font-semibold tracking-[-0.005em] tabular lg:text-lg"
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="results-list"
        onClick={() => sheet.change(expanded ? "peek" : "list")}
        className="min-h-11 min-w-0 text-left lg:hidden"
      >
        {query && !expanded ? t("showResults", { count, query }) : heading}
      </button>
      <span className="max-lg:hidden">{heading}</span>
      {pending && (
        <LoaderCircle
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin text-muted motion-reduce:animate-[spin_2s_linear_infinite]"
        />
      )}
    </h1>
  );
}
