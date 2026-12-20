"use client";

import { LocateFixed, LocateOff, Minus, Plus, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";

const square =
  "pressable flex size-11 items-center justify-center rounded-md border border-raised-border bg-surface text-text shadow-1 hover:bg-bg [&_svg]:size-5";

/**
 * Locate on phones (a round button just above the sheet); locate and zoom on desktop, bottom-right.
 * Phones zoom with a pinch, so they get no zoom buttons.
 */
export function MapControls({
  locationDenied,
  onLocate,
  onZoomIn,
  onZoomOut,
}: {
  locationDenied: boolean;
  onLocate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}) {
  const t = useTranslations("map");
  const LocateIcon = locationDenied ? LocateOff : LocateFixed;
  return (
    <>
      <button
        type="button"
        onClick={onLocate}
        aria-label={t("locate")}
        className="pressable absolute right-3 bottom-[calc(var(--sheet-h)+12px)] z-[1000] flex size-12 items-center justify-center rounded-full border border-raised-border bg-surface text-text shadow-1 lg:hidden"
      >
        <LocateIcon aria-hidden="true" className="size-5" />
      </button>
      <div className="absolute right-4 bottom-10 z-[1000] flex flex-col gap-2 max-lg:hidden">
        <button
          type="button"
          onClick={onLocate}
          aria-label={t("locate")}
          className={square}
        >
          <LocateIcon aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          aria-label={t("zoomIn")}
          className={square}
        >
          <Plus aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label={t("zoomOut")}
          className={square}
        >
          <Minus aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

/** Shown under the chips once tiles keep failing to load. */
export function OfflinePill() {
  const t = useTranslations("map");
  return (
    <p
      role="status"
      className="absolute inset-x-3 top-15 z-[1000] mx-auto flex w-fit items-center gap-2 rounded-full border border-raised-border bg-surface-raised px-4 py-2 text-sm shadow-1 lg:top-17"
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0 text-danger" />
      {t("offline")}
    </p>
  );
}
