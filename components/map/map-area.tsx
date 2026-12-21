"use client";

import type { LatLngBounds, Map as LeafletMap } from "leaflet";
import dynamic from "next/dynamic";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { usePlaceText } from "@/components/place/use-place-text";
import type { MapPlace } from "@/lib/queries/places";
import { ChipRow } from "./chip-row";
import type { MapPin, UserLocation } from "./map-canvas";
import { MapControls, OfflinePill } from "./map-controls";
import { prefersReducedMotion } from "./motion";
import type { Highlight } from "./place-row";
import type { SelectPlace } from "./use-place-selection";

const loadMapCanvas = () => import("./map-canvas");
// The map's tiles are the page's largest paint, so its code starts loading as soon as this module runs in the browser, not once the page has hydrated.
if (typeof window !== "undefined") loadMapCanvas();
const MapCanvas = dynamic(loadMapCanvas, {
  ssr: false,
  loading: MapLoading,
});

/** Each place as a pin: its price tier on the pill, and its name, price and rating for screen readers. */
function useMapPins(places: MapPlace[]) {
  const t = useTranslations("map");
  const text = usePlaceText();
  const format = useFormatter();
  const pins = useMemo<MapPin[]>(
    () =>
      places.map((place) => {
        const price = text.priceFull(place.priceRange);
        const { id, lat, lng, priceRange, name } = place;
        return {
          id,
          lat,
          lng,
          priceRange,
          label: text.priceShort(priceRange),
          name:
            place.rating === null
              ? t("pinNoReviews", { name, price })
              : t("pin", { name, price, rating: text.rating(place.rating) }),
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
  return { pins, clusterLabel, clusterName };
}

interface MapAreaProps {
  places: MapPlace[];
  areas: string[];
  tileUrl: string;
  attribution: string;
  map: LeafletMap | null;
  here: { user: UserLocation | null; denied: boolean; locate: () => void };
  selectedId: string | null;
  highlight: Highlight;
  onSelect: SelectPlace;
  onReady: (map: LeafletMap) => void;
  onMoveEnd: (bounds: LatLngBounds) => void;
}

/** The map with its chips, controls and offline notice; on desktop it fills the right of the screen. */
export function MapArea(props: MapAreaProps) {
  const { map, here, highlight } = props;
  const t = useTranslations("map");
  const tHome = useTranslations("home");
  const [tilesFailing, setTilesFailing] = useState(false);
  const { pins, clusterLabel, clusterName } = useMapPins(props.places);
  const zoom = (direction: 1 | -1) =>
    map?.setZoom(map.getZoom() + direction, {
      animate: !prefersReducedMotion(),
    });

  return (
    <div className="absolute inset-0 lg:relative lg:inset-auto lg:col-start-2 lg:row-span-3 lg:row-start-1">
      <ChipRow areas={props.areas} resultCount={props.places.length} />
      <a
        href="#results-heading"
        className="sr-only rounded-md bg-surface-raised px-4 py-3 font-semibold shadow-2 focus:not-sr-only focus:absolute focus:top-14 focus:left-3 focus:z-[1400]"
      >
        {tHome("skipToList")}
      </a>
      <MapCanvas
        pins={pins}
        selectedId={props.selectedId}
        highlightedId={highlight.id}
        user={here.user}
        tileUrl={props.tileUrl}
        attribution={props.attribution}
        label={t("label")}
        clusterLabel={clusterLabel}
        clusterName={clusterName}
        onSelect={props.onSelect}
        onHighlight={highlight.set}
        onReady={props.onReady}
        onMoveEnd={props.onMoveEnd}
        onTilesFailing={setTilesFailing}
      />
      <MapControls
        locationDenied={here.denied}
        onLocate={here.locate}
        onZoomIn={() => zoom(1)}
        onZoomOut={() => zoom(-1)}
      />
      {tilesFailing && <OfflinePill />}
    </div>
  );
}

/** Stands in for the map while its code loads: a quiet field, named for screen readers. */
function MapLoading() {
  const t = useTranslations("map");
  return (
    <div role="status" className="skeleton size-full rounded-none">
      <span className="sr-only">{t("loading")}</span>
    </div>
  );
}
