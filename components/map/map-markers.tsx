"use client";

import {
  divIcon,
  type LeafletKeyboardEvent,
  type Map as LeafletMap,
  type Marker as LeafletMarker,
} from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Marker, useMap, useMapEvents } from "react-leaflet";
import Supercluster from "supercluster";
import { MAP_MAX_ZOOM } from "@/lib/constants";
import { clusterDiameter, clusterHtml, pinHtml } from "@/lib/map/markers";
import type { MapCanvasProps, MapPin, UserLocation } from "./map-canvas";
import { prefersReducedMotion } from "./motion";

// Leaflet adds each marker's screen y to its z-index, so a rank step must outweigh any screen height.
const RANK_STEP = 10_000;

type ClusterIndex = Supercluster<{ id: string }>;

function useClusters(pins: MapPin[]) {
  const map = useMap();
  const [view, setView] = useState(() => readView(map));
  useMapEvents({ moveend: () => setView(readView(map)) });
  const index = useMemo(() => {
    const next: ClusterIndex = new Supercluster({
      radius: 48,
      extent: 256,
      maxZoom: 16,
    });
    next.load(
      pins.map((pin) => ({
        type: "Feature",
        properties: { id: pin.id },
        geometry: { type: "Point", coordinates: [pin.lng, pin.lat] },
      })),
    );
    return next;
  }, [pins]);
  // Supercluster indexes whole zoom levels; between two, it uses the farther one.
  return { index, items: index.getClusters(view.bbox, Math.floor(view.zoom)) };
}

function readView(map: LeafletMap) {
  const bounds = map.getBounds();
  return {
    bbox: [
      bounds.getWest(),
      bounds.getSouth(),
      bounds.getEast(),
      bounds.getNorth(),
    ] as [number, number, number, number],
    zoom: map.getZoom(),
  };
}

export function Markers({
  pins,
  selectedId,
  highlightedId,
  clusterLabel,
  clusterName,
  onSelect,
  onHighlight,
}: MapCanvasProps) {
  const map = useMap();
  // The selected pin stays a pin at every zoom, so it is left out of the clusters.
  const clustered = useMemo(
    () => pins.filter((pin) => pin.id !== selectedId),
    [pins, selectedId],
  );
  const { index, items } = useClusters(clustered);
  const byId = useMemo(
    () => new Map(pins.map((pin, rank) => [pin.id, { pin, rank }])),
    [pins],
  );
  const selected = selectedId ? byId.get(selectedId) : undefined;
  const top = (pins.length + 1) * RANK_STEP;

  return (
    <>
      {items.map((item) => {
        const [lng, lat] = item.geometry.coordinates;
        if ("cluster" in item.properties && item.properties.cluster) {
          const { cluster_id: clusterId, point_count: count } = item.properties;
          return (
            <ClusterMarker
              key={`cluster-${clusterId}`}
              lat={lat}
              lng={lng}
              count={count}
              label={clusterLabel(count)}
              name={clusterName(count)}
              onOpen={() =>
                map.flyTo(
                  [lat, lng],
                  Math.min(
                    index.getClusterExpansionZoom(clusterId),
                    MAP_MAX_ZOOM,
                  ),
                  { animate: !prefersReducedMotion() },
                )
              }
            />
          );
        }
        const entry = byId.get(item.properties.id);
        if (!entry) return null;
        const highlighted = entry.pin.id === highlightedId;
        return (
          <PinMarker
            key={entry.pin.id}
            pin={entry.pin}
            state={highlighted ? "highlighted" : "idle"}
            zIndexOffset={
              highlighted ? top : (pins.length - entry.rank) * RANK_STEP
            }
            onSelect={onSelect}
            onHighlight={onHighlight}
          />
        );
      })}
      {selected && (
        <PinMarker
          key={`selected-${selected.pin.id}`}
          pin={selected.pin}
          state="selected"
          zIndexOffset={top + RANK_STEP}
          onSelect={onSelect}
          onHighlight={onHighlight}
        />
      )}
    </>
  );
}

function PinMarker({
  pin,
  state,
  zIndexOffset,
  onSelect,
  onHighlight,
}: {
  pin: MapPin;
  state: "idle" | "highlighted" | "selected";
  zIndexOffset: number;
  onSelect: (id: string) => void;
  onHighlight: (id: string | null) => void;
}) {
  const marker = useRef<LeafletMarker>(null);
  const position = useMemo(
    () => [pin.lat, pin.lng] as [number, number],
    [pin.lat, pin.lng],
  );
  const icon = useMemo(
    () =>
      divIcon({
        className: "map-pin",
        html: pinHtml({ label: pin.label, priceRange: pin.priceRange, state }),
        iconSize: [88, 44],
        iconAnchor: [44, 44],
      }),
    [pin.label, pin.priceRange, state],
  );
  const handlers = useMemo(
    () => ({
      click: () => onSelect(pin.id),
      keydown: (event: LeafletKeyboardEvent) => {
        const { key } = event.originalEvent;
        if (key !== "Enter" && key !== " ") return;
        event.originalEvent.preventDefault();
        onSelect(pin.id);
      },
      mouseover: () => onHighlight(pin.id),
      mouseout: () => onHighlight(null),
    }),
    [pin.id, onSelect, onHighlight],
  );

  // Leaflet sets a marker's title only when it creates the element, so a new language updates it
  // here. The place id lets the map screen give focus back to this pin.
  useEffect(() => {
    const current = marker.current;
    if (!current) return;
    current.options.title = pin.name;
    current.getElement()?.setAttribute("title", pin.name);
    current.getElement()?.setAttribute("data-place-id", pin.id);
  }, [pin.id, pin.name]);

  return (
    <Marker
      ref={marker}
      position={position}
      icon={icon}
      title={pin.name}
      zIndexOffset={zIndexOffset}
      eventHandlers={handlers}
    />
  );
}

function ClusterMarker({
  lat,
  lng,
  count,
  label,
  name,
  onOpen,
}: {
  lat: number;
  lng: number;
  count: number;
  label: string;
  name: string;
  onOpen: () => void;
}) {
  const box = Math.max(44, clusterDiameter(count));
  const icon = useMemo(
    () =>
      divIcon({
        className: "map-cluster",
        html: clusterHtml(count, label),
        iconSize: [box, box],
      }),
    [count, label, box],
  );
  const handlers = useMemo(
    () => ({
      click: onOpen,
      keydown: (event: LeafletKeyboardEvent) => {
        const { key } = event.originalEvent;
        if (key !== "Enter" && key !== " ") return;
        event.originalEvent.preventDefault();
        onOpen();
      },
    }),
    [onOpen],
  );
  return (
    <Marker
      position={[lat, lng]}
      icon={icon}
      title={name}
      eventHandlers={handlers}
    />
  );
}

export function UserDot({ user }: { user: UserLocation }) {
  const icon = useMemo(
    () =>
      divIcon({
        className: "",
        html: '<span class="user-dot block"></span>',
        iconSize: [16, 16],
      }),
    [],
  );
  return (
    <>
      <Circle
        center={[user.lat, user.lng]}
        radius={user.accuracy}
        interactive={false}
        pathOptions={{ className: "user-accuracy" }}
      />
      <Marker
        position={[user.lat, user.lng]}
        icon={icon}
        interactive={false}
        keyboard={false}
      />
    </>
  );
}
