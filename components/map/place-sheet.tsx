"use client";

import { motion } from "motion/react";
import { useCallback, useState } from "react";
import { useSharePlace } from "@/components/place/use-share-place";
import type { ToastMessage } from "@/components/ui/toast";
import { useExit } from "@/components/ui/use-exit";
import type { MapPlace } from "@/lib/queries/places";
import { PlacePreview } from "./place-preview";
import { usePlaceSelection } from "./use-place-selection";
import { useReportHeight } from "./use-report-height";
import { FLICK_SPEED, useSheetDrag } from "./use-sheet-drag";

// Dragging the sheet down past this share of its height closes it.
const CLOSE_SHARE = 0.3;

/** The open place: which one, the sheet that keeps showing it while it slides away, and its height on phones. */
export function useOpenPlace(places: MapPlace[]) {
  const { selected, select, close, headingRef } = usePlaceSelection(places);
  const exit = useExit(selected);
  const [height, setHeight] = useState<number | null>(null);
  const { done } = exit;
  // Escape skips the exit slide: the sheet goes at once.
  const closeAtOnce = useCallback(() => {
    close();
    done();
  }, [close, done]);
  return {
    selected,
    select,
    close,
    closeAtOnce,
    headingRef,
    exit,
    height,
    setHeight,
  };
}

interface PlaceSheetProps {
  /** The place on the sheet, kept while it slides away after closing. */
  place: MapPlace;
  open: ReturnType<typeof useOpenPlace>;
  distanceOf: (place: MapPlace) => string | null;
  onToast: (toast: ToastMessage) => void;
}

/** The open place: a bottom sheet on phones, above the list on desktop. */
export function PlaceSheet({ place, open, ...props }: PlaceSheetProps) {
  const share = useSharePlace(props.onToast);
  const { sheet, y, handle } = useSheetDrag<HTMLDivElement>(
    (height) => height,
    ({ offset, velocity, height }) => {
      if (velocity > FLICK_SPEED || offset > height * CLOSE_SHARE) open.close();
    },
  );
  useReportHeight(sheet, open.setHeight);
  const { leaving } = open.exit;

  return (
    <motion.div
      ref={sheet}
      style={{ y }}
      inert={leaving}
      data-leaving={leaving || undefined}
      onTransitionEnd={open.exit.onTransitionEnd}
      className="absolute inset-x-0 bottom-0 z-[1150] flex max-h-[75dvh] flex-col rounded-t-lg bg-surface shadow-sheet transition-[translate,opacity] duration-(--dur-sheet-in) ease-(--ease-drawer) data-leaving:pointer-events-none data-leaving:opacity-0 data-leaving:duration-(--dur-sheet-out) data-leaving:ease-(--ease-out) motion-reduce:duration-(--dur-fast) motion-reduce:starting:opacity-0 max-lg:motion-safe:starting:translate-y-full max-lg:motion-safe:data-leaving:translate-y-full lg:relative lg:z-10 lg:col-start-1 lg:row-start-2 lg:max-h-[60dvh] lg:rounded-none lg:border-r lg:border-b lg:border-line lg:shadow-none"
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
          distance={props.distanceOf(place)}
          headingRef={open.headingRef}
          onClose={open.close}
          onShare={() => share(place)}
        />
      </div>
    </motion.div>
  );
}
