"use client";

import { divIcon } from "leaflet";
import { useMemo } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { MAP_MAX_ZOOM, type PriceRange } from "@/lib/constants";
import { pinHtml } from "@/lib/map/markers";

const ZOOM = 16;

/** A map that only shows where a place is; the person cannot move or zoom it. */
export default function MiniMapCanvas({
  lat,
  lng,
  priceRange,
  label,
  tileUrl,
  attribution,
}: {
  lat: number;
  lng: number;
  priceRange: PriceRange;
  label: string;
  tileUrl: string;
  attribution: string;
}) {
  const icon = useMemo(
    () =>
      divIcon({
        className: "map-pin",
        html: pinHtml({ label, priceRange, state: "idle" }),
        iconSize: [88, 44],
        iconAnchor: [44, 44],
      }),
    [label, priceRange],
  );
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={ZOOM}
      maxZoom={MAP_MAX_ZOOM}
      dragging={false}
      touchZoom={false}
      doubleClickZoom={false}
      scrollWheelZoom={false}
      boxZoom={false}
      keyboard={false}
      zoomControl={false}
      className="z-0 size-full"
    >
      <TileLayer url={tileUrl} attribution={attribution} />
      <Marker
        position={[lat, lng]}
        icon={icon}
        interactive={false}
        keyboard={false}
      />
    </MapContainer>
  );
}
