"use client";

import { divIcon, latLngBounds } from "leaflet";
import { useMemo } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { MAP_MAX_ZOOM, type PriceRange } from "@/lib/constants";
import { pinHtml } from "@/lib/map/markers";

const ZOOM = 16;
const FIT_PADDING: [number, number] = [32, 32];

interface MapPoint {
  lat: number;
  lng: number;
  priceRange: PriceRange;
  label: string;
}

/** A map that only shows where places are, one close up or several fitted in view; the person cannot move or zoom it. */
export default function MiniMapCanvas({
  points,
  tileUrl,
  attribution,
}: {
  points: MapPoint[];
  tileUrl: string;
  attribution: string;
}) {
  const icons = useMemo(
    () =>
      points.map((point) =>
        divIcon({
          className: "map-pin",
          html: pinHtml({
            label: point.label,
            priceRange: point.priceRange,
            state: "idle",
          }),
          iconSize: [88, 44],
          iconAnchor: [44, 44],
        }),
      ),
    [points],
  );
  const [first] = points;
  const fit = points.length > 1;
  return (
    <MapContainer
      {...(fit
        ? {
            bounds: latLngBounds(points.map((p) => [p.lat, p.lng])),
            boundsOptions: { padding: FIT_PADDING },
          }
        : { center: [first.lat, first.lng], zoom: ZOOM })}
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
      {points.map((point, i) => (
        <Marker
          key={`${point.lat},${point.lng}`}
          position={[point.lat, point.lng]}
          icon={icons[i]}
          interactive={false}
          keyboard={false}
        />
      ))}
    </MapContainer>
  );
}
