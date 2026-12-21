"use client";

import type { ReactNode } from "react";
import { track } from "@/lib/analytics-events";
import { DIRECTIONS_URL } from "@/lib/constants";

/** The link out to the phone's maps app, counted as a Directions tap, the number the growth plan is built around. */
export function DirectionsLink({
  place,
  from,
  className,
  children,
}: {
  place: { id: string; area: string; lat: number; lng: number };
  from: "map" | "place_page" | "location";
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`${DIRECTIONS_URL}&query=${place.lat},${place.lng}`}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() =>
        track("directions_tapped", {
          place_id: place.id,
          area: place.area,
          from,
        })
      }
    >
      {children}
    </a>
  );
}
