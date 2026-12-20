"use client";

import {
  type LatLngBounds,
  type LatLngBoundsExpression,
  type Map as LeafletMap,
  point,
} from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { BALI_BOUNDS, MAP_MAX_ZOOM, type PriceRange } from "@/lib/constants";
import { Markers, UserDot } from "./map-markers";
import { prefersReducedMotion } from "./motion";

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  priceRange: PriceRange;
  /** The compact price tier shown on the pin. */
  label: string;
  /** The pin's accessible name: place, full price tier and rating. */
  name: string;
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
}

export interface MapCanvasProps {
  /** Ranked best first; a higher rank stacks above lower ones. */
  pins: MapPin[];
  selectedId: string | null;
  highlightedId: string | null;
  user: UserLocation | null;
  tileUrl: string;
  attribution: string;
  label: string;
  clusterLabel: (count: number) => string;
  clusterName: (count: number) => string;
  onSelect: (id: string) => void;
  onHighlight: (id: string | null) => void;
  onReady: (map: LeafletMap) => void;
  onMoveEnd: (bounds: LatLngBounds) => void;
  onTilesFailing: (failing: boolean) => void;
}

const ISLAND: LatLngBoundsExpression = [
  [BALI_BOUNDS.south, BALI_BOUNDS.west],
  [BALI_BOUNDS.north, BALI_BOUNDS.east],
];
const LIMIT: LatLngBoundsExpression = [
  [BALI_BOUNDS.south - 0.1, BALI_BOUNDS.west - 0.1],
  [BALI_BOUNDS.north + 0.1, BALI_BOUNDS.east + 0.1],
];
const ISLAND_PADDING = 16;
// A few failed tiles happen on any flaky connection; more than this means the map is not loading.
const FAILED_TILE_LIMIT = 3;
const PHONE_LAYOUT = "(width < 64rem)";

export default function MapCanvas(props: MapCanvasProps) {
  const [reduced] = useState(prefersReducedMotion);
  return (
    <MapContainer
      bounds={ISLAND}
      boundsOptions={{ padding: [ISLAND_PADDING, ISLAND_PADDING] }}
      maxBounds={LIMIT}
      maxBoundsViscosity={1}
      maxZoom={MAP_MAX_ZOOM}
      zoomControl={false}
      zoomAnimation={!reduced}
      fadeAnimation={!reduced}
      markerZoomAnimation={!reduced}
      className="z-0 size-full"
    >
      <Tiles {...props} />
      <MapSetup {...props} />
      <Markers {...props} />
      {props.user && <UserDot user={props.user} />}
    </MapContainer>
  );
}

function Tiles({ tileUrl, attribution, onTilesFailing }: MapCanvasProps) {
  const failed = useRef(0);
  const handlers = useMemo(
    () => ({
      tileerror: () => {
        failed.current += 1;
        if (failed.current > FAILED_TILE_LIMIT) onTilesFailing(true);
      },
      load: () => {
        failed.current = 0;
        onTilesFailing(false);
      },
    }),
    [onTilesFailing],
  );
  return (
    <TileLayer
      url={tileUrl}
      attribution={attribution}
      maxZoom={MAP_MAX_ZOOM}
      eventHandlers={handlers}
    />
  );
}

/** Names the map for screen readers, keeps the whole island as the farthest zoom, and reports moves. */
function MapSetup({ label, onReady, onMoveEnd }: MapCanvasProps) {
  const map = useMap();
  useMapEvents({ moveend: () => onMoveEnd(map.getBounds()) });

  useEffect(() => {
    const container = map.getContainer();
    container.setAttribute("role", "region");
    container.setAttribute("aria-label", label);
  }, [map, label]);

  useEffect(() => {
    // A fixed minimum zoom would crop the island on narrow phones, so it is the zoom that fits it.
    const fitIsland = () =>
      map.setMinZoom(
        map.getBoundsZoom(
          ISLAND,
          false,
          point(ISLAND_PADDING * 2, ISLAND_PADDING * 2),
        ),
      );
    const placeAttribution = () =>
      map.attributionControl.setPosition(
        window.matchMedia(PHONE_LAYOUT).matches ? "bottomleft" : "bottomright",
      );
    fitIsland();
    placeAttribution();
    map.on("resize", fitIsland);
    map.on("resize", placeAttribution);
    // Leaflet only notices window resizes; the opening also shrinks and grows the map on phones.
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(map.getContainer());
    onReady(map);
    onMoveEnd(map.getBounds());
    return () => {
      resize.disconnect();
      map.off("resize", fitIsland);
      map.off("resize", placeAttribution);
    };
  }, [map, onReady, onMoveEnd]);

  return null;
}
