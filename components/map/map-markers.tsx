"use client";

import {
  divIcon,
  type LeafletKeyboardEvent,
  type Map as LeafletMap,
  type Marker as LeafletMarker,
} from "leaflet";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { Circle, Marker, useMap, useMapEvents } from "react-leaflet";
import Supercluster from "supercluster";
import { MAP_MAX_ZOOM } from "@/lib/constants";
import { clusterDiameter, clusterHtml, pinHtml } from "@/lib/map/markers";
import type { MapCanvasProps, MapPin, UserLocation } from "./map-canvas";
import { prefersReducedMotion } from "./motion";
import type { SelectPlace } from "./use-place-selection";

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

/** Enter or Space on a focused marker presses it, as on a button. */
const pressKeys = (onPress: () => void) => (event: LeafletKeyboardEvent) => {
  const { key } = event.originalEvent;
  if (key !== "Enter" && key !== " ") return;
  event.originalEvent.preventDefault();
  onPress();
};

/** The clusters and pins in view, each pin with its rank. The selected pin stays a pin at every zoom. */
function useRankedPins(pins: MapPin[], selectedId: string | null) {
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
  return { index, items, byId, selected };
}

export function Markers(props: MapCanvasProps) {
  const { pins, highlightedId, clusterLabel, clusterName } = props;
  const { index, items, byId, selected } = useRankedPins(
    pins,
    props.selectedId,
  );
  const top = (pins.length + 1) * RANK_STEP;
  const pinProps = { onSelect: props.onSelect, onHighlight: props.onHighlight };

  return (
    <>
      {items.map((item) => {
        if ("cluster" in item.properties && item.properties.cluster) {
          return (
            <ClusterMarker
              key={`cluster-${item.properties.cluster_id}`}
              cluster={item as ClusterFeature}
              index={index}
              label={clusterLabel}
              name={clusterName}
            />
          );
        }
        const entry = byId.get(item.properties.id);
        if (!entry) return null;
        const highlighted = entry.pin.id === highlightedId;
        const rankZ = (pins.length - entry.rank) * RANK_STEP;
        return (
          <PinMarker
            {...pinProps}
            key={entry.pin.id}
            pin={entry.pin}
            state={highlighted ? "highlighted" : "idle"}
            zIndexOffset={highlighted ? top : rankZ}
          />
        );
      })}
      {selected && (
        <PinMarker
          {...pinProps}
          key={`selected-${selected.pin.id}`}
          pin={selected.pin}
          state="selected"
          zIndexOffset={top + RANK_STEP}
        />
      )}
    </>
  );
}

/**
 * Leaflet sets a marker's title only when it creates the element, so a new language updates it
 * here. The place id lets the map screen give focus back to this pin.
 */
function usePinTitle(marker: RefObject<LeafletMarker | null>, pin: MapPin) {
  useEffect(() => {
    const current = marker.current;
    if (!current) return;
    current.options.title = pin.name;
    current.getElement()?.setAttribute("title", pin.name);
    current.getElement()?.setAttribute("data-place-id", pin.id);
  }, [marker, pin.id, pin.name]);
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
  onSelect: SelectPlace;
  onHighlight: (id: string | null) => void;
}) {
  const marker = useRef<LeafletMarker>(null);
  usePinTitle(marker, pin);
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
      keydown: pressKeys(() => onSelect(pin.id)),
      mouseover: () => onHighlight(pin.id),
      mouseout: () => onHighlight(null),
    }),
    [pin.id, onSelect, onHighlight],
  );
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

type ClusterFeature = Supercluster.ClusterFeature<Supercluster.AnyProps>;

/** A group of nearby places; pressing it zooms in until they come apart. */
function ClusterMarker({
  cluster,
  index,
  label,
  name,
}: {
  cluster: ClusterFeature;
  index: ClusterIndex;
  label: (count: number) => string;
  name: (count: number) => string;
}) {
  const map = useMap();
  const [lng, lat] = cluster.geometry.coordinates;
  const { cluster_id: id, point_count: count } = cluster.properties;
  const box = Math.max(44, clusterDiameter(count));
  const text = label(count);
  const icon = useMemo(
    () =>
      divIcon({
        className: "map-cluster",
        html: clusterHtml(count, text),
        iconSize: [box, box],
      }),
    [count, text, box],
  );
  const open = () =>
    map.flyTo(
      [lat, lng],
      Math.min(index.getClusterExpansionZoom(id), MAP_MAX_ZOOM),
      { animate: !prefersReducedMotion() },
    );
  return (
    <Marker
      position={[lat, lng]}
      icon={icon}
      title={name(count)}
      eventHandlers={{ click: open, keydown: pressKeys(open) }}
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
