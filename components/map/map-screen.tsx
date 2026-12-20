"use client";

import type { LatLngBounds, Map as LeafletMap } from "leaflet";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePlaceText } from "@/components/place/use-place-text";
import { Toast, type ToastMessage } from "@/components/ui/toast";
import { useExit } from "@/components/ui/use-exit";
import { INTRO_COOKIE } from "@/lib/constants";
import { distanceKm, formatDistance } from "@/lib/geo";
import { pinMove } from "@/lib/map/pin-move";
import type { MapPlace } from "@/lib/queries/places";
import { sharePlace } from "@/lib/share";
import { LIMIT } from "./bounds";
import { ChipRow } from "./chip-row";
import { usePlaceFilters } from "./filters-context";
import type { MapPin, UserLocation } from "./map-canvas";
import { MapControls, OfflinePill } from "./map-controls";
import { prefersReducedMotion } from "./motion";
import { Opening } from "./opening";
import { PlaceSheet } from "./place-sheet";
import { ResultsPanel, type SheetMode } from "./results-panel";
import { usePlaceSelection } from "./use-place-selection";

const MapCanvas = dynamic(() => import("./map-canvas"), {
  ssr: false,
  loading: MapLoading,
});

// The in-view count waits for the map to settle, so a fling does not re-rank the list every frame.
const MOVE_SETTLE_MS = 250;
const PHONE_LAYOUT = "(width < 64rem)";
// Room the chips take at the top of the map, and the peek sheet at the bottom on phones.
const CHIPS_SPACE = 68;
const PEEK_SPACE = 104;
const PIN_MARGIN = 24;
// Close enough that the map's bounds never stop a pan to clear the sheet, anywhere on the island.
const REVEAL_ZOOM = 13;
const YEAR_SECONDS = 60 * 60 * 24 * 365;

export function MapScreen({
  places,
  areas,
  tileUrl,
  attribution,
  firstVisit,
}: {
  /** Every place matching the URL's filters, best first. */
  places: MapPlace[];
  areas: string[];
  tileUrl: string;
  attribution: string;
  firstVisit: boolean;
}) {
  const t = useTranslations("map");
  const tHome = useTranslations("home");
  const tPreview = useTranslations("preview");
  const text = usePlaceText();
  const format = useFormatter();
  const locale = useLocale();
  const params = useSearchParams();
  const { committed } = usePlaceFilters();

  const [map, setMap] = useState<LeafletMap | null>(null);
  const [bounds, setBounds] = useState<LatLngBounds | null>(null);
  const [mode, setMode] = useState<SheetMode>("peek");
  const [instant, setInstant] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [user, setUser] = useState<UserLocation | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [tilesFailing, setTilesFailing] = useState(false);
  const [introDismissed, setIntroDismissed] = useState(false);
  const [placeHeight, setPlaceHeight] = useState<number | null>(null);
  const [introHeight, setIntroHeight] = useState<number | null>(null);

  const { selected, select, close, headingRef } = usePlaceSelection(places);
  const introOpen = params.has("intro") || (firstVisit && !introDismissed);
  const sheet = useExit(selected);
  const intro = useExit(introOpen || null);
  const searching = committed.q !== "";
  // What covers the bottom of the map on phones: the open place, the opening, or the peek sheet.
  const sheetHeight = selected ? placeHeight : introOpen ? introHeight : null;

  // With nothing on the map, the phone's list opens so its empty state can say what to do next.
  const empty = places.length === 0;
  useEffect(() => {
    if (empty) setMode("list");
  }, [empty]);

  const moveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onMoveEnd = useCallback((next: LatLngBounds) => {
    clearTimeout(moveTimer.current);
    moveTimer.current = setTimeout(() => setBounds(next), MOVE_SETTLE_MS);
  }, []);
  useEffect(() => () => clearTimeout(moveTimer.current), []);

  const listed = useMemo(
    () =>
      searching || !bounds
        ? places
        : places.filter((place) => bounds.contains([place.lat, place.lng])),
    [places, bounds, searching],
  );

  const pins = useMemo<MapPin[]>(
    () =>
      places.map((place) => {
        const price = text.priceFull(place.priceRange);
        return {
          id: place.id,
          lat: place.lat,
          lng: place.lng,
          priceRange: place.priceRange,
          label: text.priceShort(place.priceRange),
          name:
            place.rating === null
              ? t("pinNoReviews", { name: place.name, price })
              : t("pin", {
                  name: place.name,
                  price,
                  rating: text.rating(place.rating),
                }),
        };
      }),
    [places, text, t],
  );
  const clusterLabel = useCallback(
    (count: number) =>
      format.number(count, {
        notation: count >= 1000 ? "compact" : "standard",
      }),
    [format],
  );
  const clusterName = useCallback(
    (count: number) => t("cluster", { count: clusterLabel(count) }),
    [t, clusterLabel],
  );
  const distanceOf = useCallback(
    (place: MapPlace) =>
      user ? formatDistance(distanceKm(user, place), locale) : null,
    [user, locale],
  );

  // A search covers all of Bali, so the map shows wherever its results are.
  const resultKey = places.map((place) => place.id).join();
  // resultKey stands in for places: a new array with the same results must not move the map.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see the line above
  useEffect(() => {
    if (!map || !searching || places.length === 0) return;
    const phone = window.matchMedia(PHONE_LAYOUT).matches;
    map.fitBounds(
      places.map((place) => [place.lat, place.lng]),
      {
        paddingTopLeft: [16, CHIPS_SPACE],
        paddingBottomRight: [16, phone ? PEEK_SPACE : 16],
        maxZoom: 16,
        animate: !prefersReducedMotion(),
      },
    );
  }, [map, searching, resultKey]);

  // The selected pin moves into view only when the sheet would hide it.
  useEffect(() => {
    if (!map || !selected) return;
    const phone = window.matchMedia(PHONE_LAYOUT).matches;
    const below = (phone ? (sheetHeight ?? 0) : 0) + PIN_MARGIN;
    const size = map.getSize();
    const [[south, west], [north, east]] = LIMIT;
    const topLeft = map.latLngToContainerPoint([north, west]);
    const bottomRight = map.latLngToContainerPoint([south, east]);
    const move = pinMove(
      map.latLngToContainerPoint([selected.lat, selected.lng]),
      {
        top: CHIPS_SPACE,
        right: size.x - PIN_MARGIN,
        bottom: size.y - below,
        left: PIN_MARGIN,
      },
      {
        top: -topLeft.y,
        right: bottomRight.x - size.x,
        bottom: bottomRight.y - size.y,
        left: -topLeft.x,
      },
    );
    const options = {
      paddingTopLeft: [PIN_MARGIN, CHIPS_SPACE] as [number, number],
      paddingBottomRight: [PIN_MARGIN, below] as [number, number],
      animate: !prefersReducedMotion(),
    };
    const pin: [number, number] = [selected.lat, selected.lng];
    if (move === "pan") map.panInside(pin, { ...options, duration: 0.35 });
    if (move === "zoom")
      map.flyToBounds([pin, pin], {
        ...options,
        maxZoom: Math.max(map.getZoom(), REVEAL_ZOOM),
        duration: 0.6,
      });
  }, [map, selected, sheetHeight]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The filter panel handles its own Escape.
      if (event.key !== "Escape" || filterOpen) return;
      // Escape skips the exit slide: the sheet goes at once.
      if (selected) {
        close();
        sheet.done();
      } else {
        setInstant(true);
        setMode("peek");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [filterOpen, selected, close, sheet.done]);

  const dismissToast = useCallback(() => setToast(null), []);

  function dismissIntro() {
    // A cookie, not local storage, so the server renders the right state with no flash.
    // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in older Safari.
    document.cookie = `${INTRO_COOKIE}=1; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
    setIntroDismissed(true);
    if (params.has("intro")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("intro");
      window.history.replaceState(null, "", url);
    }
  }

  function locate() {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocationDenied(false);
        setUser({
          lat: coords.latitude,
          lng: coords.longitude,
          accuracy: coords.accuracy,
        });
        map?.flyTo([coords.latitude, coords.longitude], 15, {
          animate: !prefersReducedMotion(),
          duration: 0.6,
        });
      },
      (error) => {
        const denied = error.code === error.PERMISSION_DENIED;
        setLocationDenied(denied);
        setToast({
          tone: "alert",
          text: t(denied ? "locationDenied" : "locationFailed"),
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function share() {
    if (!selected) return;
    const outcome = await sharePlace(selected);
    if (outcome === "copied") {
      setToast({ tone: "status", text: tPreview("linkCopied") });
    } else if (outcome === "failed") {
      setToast({ tone: "alert", text: tPreview("copyFailed") });
    }
  }

  const zoom = (direction: 1 | -1) =>
    map?.setZoom(map.getZoom() + direction, {
      animate: !prefersReducedMotion(),
    });

  return (
    <main
      id="main"
      data-fills-viewport
      style={
        {
          "--sheet-h": sheetHeight === null ? undefined : `${sheetHeight}px`,
          "--intro-h":
            introOpen && introHeight !== null ? `${introHeight}px` : undefined,
        } as CSSProperties
      }
      className="relative min-h-0 flex-1 [--sheet-h:calc(88px+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:[--sheet-h:0px] xl:grid-cols-[400px_minmax(0,1fr)]"
    >
      {intro.shown && (
        <Opening
          leaving={intro.leaving}
          onLeft={intro.done}
          onResize={setIntroHeight}
          onNearMe={() => {
            locate();
            dismissIntro();
          }}
          onDismiss={dismissIntro}
        />
      )}

      <div className="absolute inset-0 lg:relative lg:inset-auto lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <ChipRow
          areas={areas}
          resultCount={places.length}
          open={filterOpen}
          onOpenChange={setFilterOpen}
        />
        <a
          href="#results-heading"
          className="sr-only rounded-md bg-surface-raised px-4 py-3 font-semibold shadow-2 focus:not-sr-only focus:absolute focus:top-14 focus:left-3 focus:z-[1400]"
        >
          {tHome("skipToList")}
        </a>
        <MapCanvas
          pins={pins}
          selectedId={selected?.id ?? null}
          highlightedId={highlightedId}
          user={user}
          tileUrl={tileUrl}
          attribution={attribution}
          label={t("label")}
          clusterLabel={clusterLabel}
          clusterName={clusterName}
          onSelect={select}
          onHighlight={setHighlightedId}
          onReady={setMap}
          onMoveEnd={onMoveEnd}
          onTilesFailing={setTilesFailing}
        />
        <MapControls
          locationDenied={locationDenied}
          onLocate={locate}
          onZoomIn={() => zoom(1)}
          onZoomOut={() => zoom(-1)}
        />
        {tilesFailing && <OfflinePill />}
      </div>

      <ResultsPanel
        places={listed}
        resultCount={places.length}
        mode={mode}
        instant={instant}
        covered={selected !== null}
        selectedId={selected?.id ?? null}
        highlightedId={highlightedId}
        distanceOf={distanceOf}
        onModeChange={(next) => {
          setInstant(false);
          setMode(next);
        }}
        onSelect={select}
        onHighlight={setHighlightedId}
      />

      {sheet.shown && (
        <PlaceSheet
          place={sheet.shown}
          distance={distanceOf(sheet.shown)}
          headingRef={headingRef}
          leaving={sheet.leaving}
          onResize={setPlaceHeight}
          onClose={close}
          onLeft={sheet.done}
          onShare={share}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </main>
  );
}

function MapLoading() {
  const t = useTranslations("map");
  return (
    <div className="flex size-full items-center justify-center bg-bg text-sm text-muted">
      {t("loading")}
    </div>
  );
}
