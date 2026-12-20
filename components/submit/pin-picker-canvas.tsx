"use client";

import type { Map as LeafletMap } from "leaflet";
import { useEffect } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { ISLAND, LIMIT } from "@/components/map/bounds";
import { prefersReducedMotion } from "@/components/map/motion";
import { MAP_MAX_ZOOM, PIN_ZOOM } from "@/lib/constants";
import type { LatLng } from "@/lib/geo";

const ISLAND_PADDING = 16;

/** Where the map rests: its centre is the spot the pin points at. */
export interface PinView {
  center: LatLng;
  zoom: number;
}

interface PinPickerCanvasProps {
  /** Where the map opens; the whole island when null. */
  start: LatLng | null;
  tileUrl: string;
  attribution: string;
  label: string;
  onReady: (map: LeafletMap) => void;
  onMoving: (moving: boolean) => void;
  onRest: (view: PinView) => void;
}

/** A map with no pins of its own: the spot is wherever its centre is. */
export default function PinPickerCanvas(props: PinPickerCanvasProps) {
  const { start, tileUrl, attribution } = props;
  const animate = !prefersReducedMotion();
  return (
    <MapContainer
      {...(start
        ? { center: [start.lat, start.lng], zoom: PIN_ZOOM }
        : {
            bounds: ISLAND,
            boundsOptions: { padding: [ISLAND_PADDING, ISLAND_PADDING] },
          })}
      maxBounds={LIMIT}
      maxBoundsViscosity={1}
      maxZoom={MAP_MAX_ZOOM}
      zoomControl={false}
      zoomAnimation={animate}
      fadeAnimation={animate}
      markerZoomAnimation={animate}
      className="z-0 size-full"
    >
      <TileLayer
        url={tileUrl}
        attribution={attribution}
        maxZoom={MAP_MAX_ZOOM}
      />
      <Watch {...props} />
    </MapContainer>
  );
}

function viewOf(map: LeafletMap): PinView {
  const { lat, lng } = map.getCenter();
  return { center: { lat, lng }, zoom: map.getZoom() };
}

function Watch({ label, onReady, onMoving, onRest }: PinPickerCanvasProps) {
  const map = useMap();
  useMapEvents({
    movestart: () => onMoving(true),
    moveend: () => {
      onMoving(false);
      onRest(viewOf(map));
    },
  });
  useEffect(() => {
    const container = map.getContainer();
    container.setAttribute("role", "region");
    container.setAttribute("aria-label", label);
    // The map sits under a hidden step while the details form is open, so it measures itself again when shown.
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(container);
    onReady(map);
    onRest(viewOf(map));
    return () => resize.disconnect();
  }, [map, label, onReady, onRest]);
  return null;
}
