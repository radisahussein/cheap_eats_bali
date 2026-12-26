"use client";

import type { Map as LeafletMap } from "leaflet";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import type { MapPlace } from "@/lib/queries/places";
import { MapArea } from "./map-area";
import {
  useFitToResults,
  useRevealSelected,
  useSettledBounds,
} from "./map-view";
import { Opening, useOpening } from "./opening";
import { useHighlight } from "./place-row";
import { PlaceSheet, useOpenPlace } from "./place-sheet";
import { ResultsPanel, useSheetMode } from "./results-panel";
import { useLocate } from "./use-locate";

interface MapScreenProps {
  /** Every place matching the URL's filters, best first. */
  places: MapPlace[];
  areas: string[];
  tileUrl: string;
  attribution: string;
  firstVisit: boolean;
  /** Phones open the results list instead of the map; the phone map-or-list test's second version. */
  listFirst: boolean;
}

/** Escape runs the newest handler, unless a dialog on top (the filter panel, a report) took it. */
function useEscape(onEscape: () => void) {
  const latest = useRef(onEscape);
  latest.current = onEscape;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Radix dialogs handle Escape first and mark it handled.
      if (event.key === "Escape" && !event.defaultPrevented) latest.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}

/** The home page's Find food near me opens the map with ?near: it asks for the location once and, like the opening's own button, closes the opening. */
function useNearOnArrival(locate: () => void, dismissOpening: () => void) {
  const asked = useSearchParams().has("near");
  const latest = useRef({ locate, dismissOpening });
  latest.current = { locate, dismissOpening };
  useEffect(() => {
    if (!asked) return;
    latest.current.locate();
    latest.current.dismissOpening();
  }, [asked]);
}

/** The map screen: the map, the results list or sheet, the open place and the first-visit opening. */
export function MapScreen(props: MapScreenProps) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const toast = useToast("top");
  const highlight = useHighlight();
  const place = useOpenPlace(props.places);
  const opening = useOpening(props.firstVisit);
  const here = useLocate(map, toast.show);
  useNearOnArrival(here.locate, opening.dismiss);
  const list = useSheetMode(props.places.length === 0, props.listFirst);
  const view = useSettledBounds();
  const sheetHeight = coverHeight(place, opening);
  useFitToResults(map, props.places, here.user);
  useRevealSelected(map, place.selected, sheetHeight);
  useEscape(place.selected ? place.closeAtOnce : list.collapse);
  const selectedId = place.selected?.id ?? null;
  const panes = { here, selectedId, highlight, onSelect: place.select };

  return (
    <main
      id="main"
      data-fills-viewport
      style={sheetVars(sheetHeight, opening.open ? opening.height : null)}
      className="relative min-h-0 flex-1 overflow-hidden [--sheet-h:88px] lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:[--sheet-h:0px] xl:grid-cols-[400px_minmax(0,1fr)]"
    >
      {opening.shown && <Opening opening={opening} onNearMe={here.locate} />}
      <MapArea
        {...props}
        {...panes}
        map={map}
        onReady={setMap}
        onMoveEnd={view.onMoveEnd}
      />
      <ResultsPanel
        {...panes}
        places={props.places}
        bounds={view.bounds}
        sheet={list}
        covered={place.selected !== null}
      />
      {place.exit.shown && (
        <PlaceSheet
          place={place.exit.shown}
          open={place}
          distanceOf={here.distanceOf}
          onToast={toast.show}
        />
      )}
      {toast.view}
    </main>
  );
}

/** What covers the bottom of the map on phones: the open place, the opening, or (null) the peek sheet. */
function coverHeight(
  place: ReturnType<typeof useOpenPlace>,
  opening: ReturnType<typeof useOpening>,
) {
  if (place.selected) return place.height;
  return opening.open ? opening.height : null;
}

/** How much of the map's bottom the phone's sheets cover, for the controls and the attribution to clear. */
function sheetVars(sheetHeight: number | null, openingHeight: number | null) {
  return {
    "--sheet-h": sheetHeight === null ? undefined : `${sheetHeight}px`,
    "--intro-h": openingHeight === null ? undefined : `${openingHeight}px`,
  } as CSSProperties;
}
