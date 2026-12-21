"use client";

import { useSearchParams } from "next/navigation";
import { type RefObject, useCallback, useEffect, useRef } from "react";
import { type OpenSource, track } from "@/lib/analytics-events";
import type { MapPlace } from "@/lib/queries/places";

const PARAM = "place";

/** Opens a place; "list" when the visitor chose it from the list of results, "map" (the default) from a pin. */
export type SelectPlace = (
  id: string,
  from?: Extract<OpenSource, "map" | "list">,
) => void;

/**
 * The open place lives in the URL (?place=<id>), so Back closes it and the link can be shared.
 * Opening pushes a history entry; switching places replaces it. Focus moves to the place's
 * heading on open and goes back to the pin or row that opened it on close.
 */
export function usePlaceSelection(places: MapPlace[]) {
  const params = useSearchParams();
  const id = params.get(PARAM);
  const selected = places.find((place) => place.id === id) ?? null;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pushed = useRef(false);
  const opener = useRef<HTMLElement | null>(null);

  const select: SelectPlace = useCallback(
    (next, from = "map") => {
      trackOpen(places, next, from);
      const url = new URL(window.location.href);
      const open = url.searchParams.has(PARAM);
      url.searchParams.set(PARAM, next);
      if (open) {
        window.history.replaceState(null, "", url);
        return;
      }
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      window.history.pushState(null, "", url);
      pushed.current = true;
    },
    [places],
  );

  const close = useCallback(() => {
    if (pushed.current) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete(PARAM);
    window.history.replaceState(null, "", url);
  }, []);

  const selectedId = selected?.id ?? null;
  useFocusFollows(selectedId, headingRef, opener);
  // Once closed, a later close must not step back out of the map.
  useEffect(() => {
    if (!selectedId) pushed.current = false;
  }, [selectedId]);

  return { selected, select, close, headingRef };
}

function trackOpen(places: MapPlace[], id: string, from: OpenSource) {
  const area = places.find((place) => place.id === id)?.area ?? "";
  track("place_opened", { place_id: id, area, from });
}

/** Focus moves to the place's heading on open, and back to the pin or row that opened it on close. */
function useFocusFollows(
  selectedId: string | null,
  headingRef: RefObject<HTMLHeadingElement | null>,
  opener: RefObject<HTMLElement | null>,
) {
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const previous = shown.current;
    shown.current = selectedId;
    if (selectedId && selectedId !== previous) {
      headingRef.current?.focus({ preventScroll: true });
    }
    if (selectedId || !previous) return;
    // A pin is rebuilt when it is selected, so the pin that opened the place may be gone; find it by id.
    const back = opener.current?.isConnected
      ? opener.current
      : document.querySelector<HTMLElement>(
          `[data-place-id="${CSS.escape(previous)}"]`,
        );
    opener.current = null;
    if (back && back !== document.body) back.focus({ preventScroll: true });
  }, [selectedId, headingRef, opener]);
}
