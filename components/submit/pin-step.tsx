"use client";

import type { Map as LeafletMap } from "leaflet";
import { CircleAlert, Crosshair, LocateFixed } from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { prefersReducedMotion } from "@/components/map/motion";
import { buttonStyles } from "@/components/ui/styles";
import { Toast, type ToastMessage } from "@/components/ui/toast";
import type { LatLng } from "@/lib/geo";
import { locationSchema } from "@/lib/validations/place";
import { AddressSearch } from "./address-search";

const PinPickerCanvas = dynamic(() => import("./pin-picker-canvas"), {
  ssr: false,
  loading: () => <div className="size-full bg-bg" />,
});

const LOCATE_ZOOM = 17;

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
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [center, setCenter] = useState<LatLng | null>(start);
  const [moving, setMoving] = useState(false);
  const [outside, setOutside] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const onReady = useCallback((ready: LeafletMap) => setMap(ready), []);
  const onCenter = useCallback((next: LatLng) => {
    setCenter({ lat: next.lat, lng: next.lng });
    setOutside(false);
  }, []);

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
        setToast({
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

  function choose() {
    if (!center) return;
    if (locationSchema.safeParse(center).success) onChosen(center);
    else setOutside(true);
  }

  return (
    <div className="relative min-h-0 flex-1">
      <PinPickerCanvas
        start={start}
        tileUrl={tileUrl}
        attribution={attribution}
        label={t("mapLabel")}
        onReady={onReady}
        onMoving={setMoving}
        onCenter={onCenter}
      />
      <AddressSearch geocoderUrl={geocoderUrl} onPick={goTo} />
      {/* The pin stays put while the map moves under it; its tail tip, the crosshair, is the map's centre. */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 z-[1000]">
        <div
          className={`absolute bottom-3 left-1/2 -translate-x-1/2 transition-transform duration-(--dur-fast) ease-(--ease-out) motion-reduce:transform-none ${moving ? "-translate-y-1.5" : ""}`}
        >
          <span className="pin" data-state="selected">
            {t("pinLabel")}
          </span>
        </div>
        <Crosshair
          aria-hidden="true"
          className="absolute size-5 -translate-x-1/2 -translate-y-1/2 text-accent"
        />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-[1100] rounded-t-lg bg-surface p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-sheet lg:inset-x-auto lg:bottom-6 lg:left-6 lg:w-[400px] lg:rounded-lg lg:pb-4">
        <p className="text-base">{t("instruction")}</p>
        {outside && (
          <p
            role="alert"
            className="mt-2 flex items-center gap-2 text-sm text-danger"
          >
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {t("outsideBali")}
          </p>
        )}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={locate}
            className={buttonStyles.secondary}
          >
            <LocateFixed aria-hidden="true" />
            {t("useMyLocation")}
          </button>
          {/* The spot is the map's centre once it rests: none before the map loads, a passing one while it moves. */}
          <button
            type="button"
            onClick={choose}
            disabled={!center || moving}
            className={`${buttonStyles.primary} flex-1`}
          >
            {t("usePoint")}
          </button>
        </div>
      </div>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
