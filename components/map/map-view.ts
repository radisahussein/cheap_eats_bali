"use client";

import type {
  LatLngBounds,
  LatLngBoundsExpression,
  LatLngTuple,
  Map as LeafletMap,
  PointTuple,
} from "leaflet";
import { useCallback, useEffect, useRef, useState } from "react";
import { type LatLng, nearestFirst } from "@/lib/geo";
import { pinMove } from "@/lib/map/pin-move";
import type { MapPlace } from "@/lib/queries/places";
import { placeFiltersToSearch } from "@/lib/validations/place-filters";
import { LIMIT } from "./bounds";
import { usePlaceFilters } from "./filters-context";
import { prefersReducedMotion } from "./motion";
import { PHONE_LAYOUT } from "./use-sheet-drag";

// Room the chips take at the top of the map, and the peek sheet at the bottom on phones.
const CHIPS_SPACE = 68;
const PEEK_SPACE = 104;
const PIN_MARGIN = 24;
// Close enough that the map's bounds never stop a pan to clear the sheet, anywhere on the island.
const REVEAL_ZOOM = 13;
const FIT_MAX_ZOOM = 16;
// Near me shows the visitor with this many of the nearest places, however far they are.
const NEAREST = 5;
// The in-view count waits for the map to settle, so a fling does not re-rank the list every frame.
const MOVE_SETTLE_MS = 250;

/** Moves the map to show every point, clear of the chips and, on phones, the peek sheet. */
export function fitView(map: LeafletMap, points: LatLngBoundsExpression) {
  const phone = window.matchMedia(PHONE_LAYOUT).matches;
  map.flyToBounds(points, {
    paddingTopLeft: [16, CHIPS_SPACE],
    paddingBottomRight: [16, phone ? PEEK_SPACE : 16],
    maxZoom: FIT_MAX_ZOOM,
    duration: 0.6,
    animate: !prefersReducedMotion(),
  });
}

const point = ({ lat, lng }: LatLng): LatLngTuple => [lat, lng];

/** The places the map should show: the visitor with the nearest few once located, otherwise all of them. */
function shownPoints(places: MapPlace[], user: LatLng | null): LatLngTuple[] {
  if (!user) return places.map(point);
  return [user, ...nearestFirst(user, places).slice(0, NEAREST)].map(point);
}

/**
 * Fits the map to the results whenever a search or a filter changes them, and to the visitor with
 * the nearest places once located, so matching places are never left inside a far-off cluster.
 * A person who handles the map while new results load has chosen their view: that answer leaves
 * the map alone. Near me is always a request to move.
 */
export function useFitToResults(
  map: LeafletMap | null,
  places: MapPlace[],
  user: LatLng | null,
) {
  const { committed, pending } = usePlaceFilters();
  const active = placeFiltersToSearch(committed) !== "";
  const handled = useHandledWhile(map, pending);
  const fittedUser = useRef(user);
  const resultKey = places.map((place) => place.id).join();
  // resultKey stands in for places: a new array with the same results must not move the map.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see the line above
  useEffect(() => {
    if (!map || !(active || user) || places.length === 0) return;
    const located = user !== fittedUser.current;
    fittedUser.current = user;
    const keepView = handled.current && !located;
    handled.current = false;
    if (!keepView) fitView(map, shownPoints(places, user));
  }, [map, active, resultKey, user]);
}

/** Becomes true when the person presses, drags or scrolls the map while `watching` is true. */
function useHandledWhile(map: LeafletMap | null, watching: boolean) {
  const handled = useRef(false);
  useEffect(() => {
    if (!map || !watching) return;
    handled.current = false;
    const container = map.getContainer();
    const mark = () => {
      handled.current = true;
    };
    container.addEventListener("pointerdown", mark);
    container.addEventListener("wheel", mark, { passive: true });
    return () => {
      container.removeEventListener("pointerdown", mark);
      container.removeEventListener("wheel", mark);
    };
  }, [map, watching]);
  return handled;
}

/** Moves the selected pin into view only when the sheet would hide it. */
export function useRevealSelected(
  map: LeafletMap | null,
  selected: LatLng | null,
  sheetHeight: number | null,
) {
  useEffect(() => {
    if (!map || !selected) return;
    const phone = window.matchMedia(PHONE_LAYOUT).matches;
    const below = (phone ? (sheetHeight ?? 0) : 0) + PIN_MARGIN;
    const size = map.getSize();
    const [[south, west], [north, east]] = LIMIT;
    const topLeft = map.latLngToContainerPoint([north, west]);
    const bottomRight = map.latLngToContainerPoint([south, east]);
    const move = pinMove(
      map.latLngToContainerPoint(point(selected)),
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
      paddingTopLeft: [PIN_MARGIN, CHIPS_SPACE] as PointTuple,
      paddingBottomRight: [PIN_MARGIN, below] as PointTuple,
      animate: !prefersReducedMotion(),
    };
    const pin = point(selected);
    if (move === "pan") map.panInside(pin, { ...options, duration: 0.35 });
    if (move === "zoom")
      map.flyToBounds([pin, pin], {
        ...options,
        maxZoom: Math.max(map.getZoom(), REVEAL_ZOOM),
        duration: 0.6,
      });
  }, [map, selected, sheetHeight]);
}

/** The map's bounds once it has come to rest. */
export function useSettledBounds() {
  const [bounds, setBounds] = useState<LatLngBounds | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onMoveEnd = useCallback((next: LatLngBounds) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setBounds(next), MOVE_SETTLE_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { bounds, onMoveEnd };
}
