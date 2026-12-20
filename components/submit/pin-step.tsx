"use client";

import type { Map as LeafletMap } from "leaflet";
import { CircleAlert, Crosshair, LocateFixed, ZoomIn } from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { prefersReducedMotion } from "@/components/map/motion";
import { buttonStyles } from "@/components/ui/styles";
import { type ToastMessage, useToast } from "@/components/ui/toast";
import { PIN_ZOOM } from "@/lib/constants";
import type { LatLng } from "@/lib/geo";
import { locationSchema } from "@/lib/validations/place";
import { AddressSearch } from "./address-search";
import type { PinView } from "./pin-picker-canvas";

const loadPinPickerCanvas = () => import("./pin-picker-canvas");
// The map's tiles are the page's largest paint, so its code starts loading as soon as this module runs in the browser, not once the page has hydrated.
if (typeof window !== "undefined") loadPinPickerCanvas();
const PinPickerCanvas = dynamic(loadPinPickerCanvas, {
  ssr: false,
  loading: () => <div className="size-full bg-bg" />,
});

const LOCATE_ZOOM = 17;

/** Where the map rests (null until it has loaded), whether it is moving, and whether the last spot chosen was off Bali. */
function usePinView() {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [view, setView] = useState<PinView | null>(null);
  const [moving, setMoving] = useState(false);
  const [outside, setOutside] = useState(false);
  const onReady = useCallback((ready: LeafletMap) => setMap(ready), []);
  const onRest = useCallback((rest: PinView) => {
    setView(rest);
    setOutside(false);
  }, []);
  const rest = moving ? null : view;
  return { map, rest, moving, setMoving, outside, setOutside, onReady, onRest };
}

/** Moves the map to the person's location or a found address, close enough to place the pin. */
function useJump(
  { map, setMoving }: ReturnType<typeof usePinView>,
  onToast: (toast: ToastMessage) => void,
) {
  const t = useTranslations("submit");
  function goTo({ lat, lng }: LatLng) {
    if (!map) return;
    // Leaflet reports the move's start a frame late; until its end, Use this point would take the old spot.
    setMoving(true);
    map.flyTo([lat, lng], LOCATE_ZOOM, {
      animate: !prefersReducedMotion(),
      duration: 0.6,
    });
  }
  function locate() {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => goTo({ lat: coords.latitude, lng: coords.longitude }),
      (error) =>
        onToast({
          tone: "alert",
          text: t(
            error.code === error.PERMISSION_DENIED
              ? "locationDenied"
              : "locationFailed",
          ),
        }),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }
  return { goTo, locate };
}

/** Step 1: the person moves the map under a fixed pin, or jumps to where they are or to an address they search. */
export function PinStep({
  start,
  tileUrl,
  attribution,
  geocoderUrl,
  onChosen,
}: {
  start: LatLng | null;
  tileUrl: string;
  attribution: string;
  geocoderUrl: string;
  onChosen: (point: LatLng) => void;
}) {
  const t = useTranslations("submit");
  const toast = useToast("top");
  const pin = usePinView();
  const jump = useJump(pin, toast.show);

  function choose() {
    if (!pin.rest) return;
    if (locationSchema.safeParse(pin.rest.center).success)
      onChosen(pin.rest.center);
    else pin.setOutside(true);
  }

  return (
    <div className="relative min-h-0 flex-1">
      <PinPickerCanvas
        start={start}
        tileUrl={tileUrl}
        attribution={attribution}
        label={t("mapLabel")}
        onReady={pin.onReady}
        onMoving={pin.setMoving}
        onRest={pin.onRest}
      />
      <AddressSearch geocoderUrl={geocoderUrl} onPick={jump.goTo} />
      <FixedPin moving={pin.moving} />
      <PinSheet
        rest={pin.rest}
        outside={pin.outside}
        onLocate={jump.locate}
        onChoose={choose}
      />
      {toast.view}
    </div>
  );
}

/** The pin stays put while the map moves under it; its tail tip, the crosshair, is the map's centre. */
function FixedPin({ moving }: { moving: boolean }) {
  const t = useTranslations("submit");
  return (
    <div className="pointer-events-none absolute top-1/2 left-1/2 z-[1000]">
      <div
        className={`absolute bottom-3 left-1/2 -translate-x-1/2 transition-transform duration-(--dur-fast) ease-(--ease-out) motion-reduce:transform-none ${moving ? "-translate-y-1.5" : ""}`}
      >
        {/* The same pin as the details step's small map, so the spot reads as the same thing on both. */}
        <span className="pin" data-tier="cheap" data-state="idle">
          {t("pinLabel")}
        </span>
      </div>
      <Crosshair
        aria-hidden="true"
        className="absolute size-5 -translate-x-1/2 -translate-y-1/2 text-accent"
      />
    </div>
  );
}

/**
 * The instruction and the two actions. Use this point waits for the map to rest (none before it loads, a passing
 * spot while it moves) and for PIN_ZOOM; a line above the buttons says so while the map is zoomed out.
 */
function PinSheet({
  rest,
  outside,
  onLocate,
  onChoose,
}: {
  rest: PinView | null;
  outside: boolean;
  onLocate: () => void;
  onChoose: () => void;
}) {
  const t = useTranslations("submit");
  const farOut = rest !== null && rest.zoom < PIN_ZOOM;
  return (
    <div className="absolute inset-x-0 bottom-0 z-[1100] rounded-t-lg bg-surface p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-sheet lg:inset-x-auto lg:bottom-6 lg:left-6 lg:w-[400px] lg:rounded-lg lg:pb-4">
      <p className="text-base">{t("instruction")}</p>
      <PinNotes farOut={farOut} outside={outside} />
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onLocate}
          className={buttonStyles.secondary}
        >
          <LocateFixed aria-hidden="true" />
          {t("useMyLocation")}
        </button>
        <button
          type="button"
          onClick={onChoose}
          disabled={!rest || farOut}
          aria-describedby={farOut ? "pin-zoom-hint" : undefined}
          className={`${buttonStyles.primary} flex-1`}
        >
          {t("usePoint")}
        </button>
      </div>
    </div>
  );
}

/** Why Use this point is waiting, or why the last spot was refused. */
function PinNotes({ farOut, outside }: { farOut: boolean; outside: boolean }) {
  const t = useTranslations("submit");
  return (
    <>
      {farOut && (
        <p
          id="pin-zoom-hint"
          className="mt-2 flex items-center gap-2 text-sm text-muted"
        >
          <ZoomIn aria-hidden="true" className="size-4 shrink-0" />
          {t("zoomIn")}
        </p>
      )}
      {outside && (
        <p
          role="alert"
          className="mt-2 flex items-center gap-2 text-sm text-danger"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {t("outsideBali")}
        </p>
      )}
    </>
  );
}
