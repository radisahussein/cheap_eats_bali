"use client";

import { LocateFixed, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useReportHeight } from "./use-report-height";
import { PHONE_LAYOUT } from "./use-sheet-drag";

/**
 * The first-visit opening: a tarp-blue sheet over the map on phones, the top of the panel on
 * desktop. It is not a dialog, so the map stays usable and focus is never trapped.
 */
export function Opening({
  leaving,
  onLeft,
  onResize,
  onNearMe,
  onDismiss,
}: {
  /** True while the dismissed opening slides away on phones; `onLeft` fires once it has gone. */
  leaving: boolean;
  onLeft: () => void;
  onResize: (height: number) => void;
  onNearMe: () => void;
  onDismiss: () => void;
}) {
  const t = useTranslations("opening");
  const section = useRef<HTMLElement>(null);
  useReportHeight(section, onResize);
  // Only the phone's opening slides away; on desktop it sits in the panel, which closes up at once.
  useEffect(() => {
    if (leaving && !window.matchMedia(PHONE_LAYOUT).matches) onLeft();
  }, [leaving, onLeft]);

  return (
    <section
      ref={section}
      aria-labelledby="opening-heading"
      inert={leaving}
      data-leaving={leaving || undefined}
      onTransitionEnd={(event) => {
        if (
          leaving &&
          event.target === event.currentTarget &&
          event.propertyName === "opacity"
        )
          onLeft();
      }}
      className="band absolute inset-x-0 bottom-0 z-[1150] rounded-t-lg transition-[translate,opacity] duration-(--dur-sheet-out) ease-(--ease-out) data-leaving:pointer-events-none data-leaving:opacity-0 motion-safe:data-leaving:translate-y-full motion-reduce:duration-(--dur-fast) lg:transition-none bg-band px-5 pt-5 pb-[calc(32px+env(safe-area-inset-bottom))] text-on-band lg:relative lg:z-auto lg:col-start-1 lg:row-start-1 lg:rounded-none lg:px-8 lg:pt-8 lg:pb-8"
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("close")}
        className="pressable absolute top-2 right-2 flex size-11 items-center justify-center rounded-full text-on-band-muted hover:bg-band-hover"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
      <h2
        id="opening-heading"
        className="pr-8 font-display text-display font-bold tracking-[0.01em] text-balance uppercase"
      >
        {t("headline")}
      </h2>
      <p className="mt-3 max-w-[34ch] text-[17px] leading-[25px] text-on-band-muted">
        {t("body")}
      </p>
      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onNearMe}
          className="pressable flex h-12 items-center justify-center gap-2 rounded-md bg-on-band px-4 text-base font-semibold text-on-band-button-text lg:h-11"
        >
          <LocateFixed aria-hidden="true" className="size-5" />
          {t("nearMe")}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="pressable flex h-12 items-center justify-center rounded-md border-[1.5px] border-on-band-muted px-4 text-base font-semibold text-on-band hover:bg-band-hover lg:h-11"
        >
          {t("browse")}
        </button>
      </div>
    </section>
  );
}
