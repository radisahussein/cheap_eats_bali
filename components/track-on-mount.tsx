"use client";

import { useEffect } from "react";
import { type AnalyticsEvent, track } from "@/lib/analytics-events";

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
