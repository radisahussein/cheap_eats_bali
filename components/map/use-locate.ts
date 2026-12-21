"use client";

import type { Map as LeafletMap } from "leaflet";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import type { ToastMessage } from "@/components/ui/toast";
import { track } from "@/lib/analytics-events";
import { distanceKm, formatDistance } from "@/lib/geo";
import type { MapPlace } from "@/lib/queries/places";
import { locationSchema } from "@/lib/validations/place";
import { ISLAND } from "./bounds";
import type { UserLocation } from "./map-canvas";
import { fitView } from "./map-view";

/**
 * Near me: asks for the visitor's location only when pressed. Inside Bali it becomes `user`, which
 * sorts the list, fits the map and gives each place its distance; outside, the map shows the whole
 * island and says why.
 */
export function useLocate(
  map: LeafletMap | null,
  onToast: (toast: ToastMessage) => void,
) {
  const t = useTranslations("map");
  const locale = useLocale();
  const [user, setUser] = useState<UserLocation | null>(null);
  const [denied, setDenied] = useState(false);
  // The answer can come after the map loads, as when Near me is pressed on the opening.
  const mapRef = useRef(map);
  mapRef.current = map;

  function located({ coords }: GeolocationPosition) {
    setDenied(false);
    const here = { lat: coords.latitude, lng: coords.longitude };
    if (locationSchema.safeParse(here).success) {
      setUser({ ...here, accuracy: coords.accuracy });
      return;
    }
    setUser(null);
    if (mapRef.current) fitView(mapRef.current, ISLAND);
    onToast({ tone: "status", text: t("outsideBali") });
  }

  function failed(error: GeolocationPositionError) {
    const blocked = error.code === error.PERMISSION_DENIED;
    setDenied(blocked);
    onToast({
      tone: "alert",
      text: t(blocked ? "locationDenied" : "locationFailed"),
    });
  }

  const locate = () => {
    track("near_me_tapped");
    navigator.geolocation.getCurrentPosition(located, failed, {
      enableHighAccuracy: true,
      timeout: 10_000,
      maximumAge: 60_000,
    });
  };

  const distanceOf = useCallback(
    (place: MapPlace) =>
      user ? formatDistance(distanceKm(user, place), locale) : null,
    [user, locale],
  );

  return { user, denied, locate, distanceOf };
}
