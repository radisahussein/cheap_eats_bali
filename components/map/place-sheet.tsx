"use client";

import type { Ref } from "react";
import type { MapPlace } from "@/lib/queries/places";
import { PlacePreview } from "./place-preview";
import { useReportHeight } from "./use-report-height";
import { FLICK_SPEED, useSheetDrag } from "./use-sheet-drag";

// Dragging the sheet down past this share of its height closes it.
const CLOSE_SHARE = 0.3;

/** The open place: a bottom sheet on phones, in place of the list on desktop. */
export function PlaceSheet({
  place,
  distance,
  headingRef,
  onResize,
  onClose,
  onShare,
}: {
  place: MapPlace;
  distance: string | null;
  headingRef: Ref<HTMLHeadingElement>;
  onResize: (height: number) => void;
  onClose: () => void;
  onShare: () => void;
}) {
  const { sheet, handle } = useSheetDrag<HTMLDivElement>(
    (height) => height,
    ({ offset, velocity, height }) => {
      if (velocity > FLICK_SPEED || offset > height * CLOSE_SHARE) onClose();
    },
  );
  useReportHeight(sheet, onResize);

  return (
    <div
      ref={sheet}
      className="absolute inset-x-0 bottom-0 z-[1150] flex max-h-[75dvh] flex-col rounded-t-lg bg-surface shadow-sheet transition-[translate,opacity] duration-(--dur-sheet-in) ease-(--ease-drawer) motion-reduce:duration-(--dur-fast) motion-reduce:starting:opacity-0 max-lg:motion-safe:starting:translate-y-full lg:relative lg:z-10 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-h-none lg:rounded-none lg:border-r lg:border-line lg:shadow-none"
    >
      <div {...handle} className="shrink-0 touch-none py-2 lg:hidden">
        <div
          aria-hidden="true"
          className="mx-auto h-1 w-9 rounded-full bg-line-strong/60"
        />
      </div>
      <div
        // Switching places crossfades the content without moving the sheet.
        key={place.id}
        className="min-h-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] transition-opacity duration-(--dur-fast) starting:opacity-0 lg:pt-3"
      >
        <PlacePreview
          place={place}
          distance={distance}
          headingRef={headingRef}
          onClose={onClose}
          onShare={onShare}
        />
      </div>
    </div>
  );
}
