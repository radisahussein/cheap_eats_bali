"use client";

import { useEffect } from "react";
import {
  type AnalyticsEvent,
  cameFromPath,
  placePageSource,
  track,
} from "@/lib/analytics-events";

/** Records an event once when a server-rendered page opens. */
export function TrackOnMount({
  event,
  props,
}: {
  event: AnalyticsEvent;
  props?: Record<string, string>;
}) {
  const serialized = JSON.stringify(props ?? {});
  useEffect(() => {
    track(event, JSON.parse(serialized));
  }, [event, serialized]);
  return null;
}

/** The place page's place_opened, with where the visitor came from; opens made on the map count there instead. */
export function PlaceOpenedOnMount({
  placeId,
  area,
}: {
  placeId: string;
  area: string;
}) {
  useEffect(() => {
    const from = placePageSource(
      window.location.search,
      cameFromPath(document.referrer, window.location.origin),
    );
    if (from) track("place_opened", { place_id: placeId, area, from });
  }, [placeId, area]);
  return null;
}
