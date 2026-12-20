"use client";

import { LocateFixed, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import { useExit } from "@/components/ui/use-exit";
import { INTRO_COOKIE } from "@/lib/constants";
import { useReportHeight } from "./use-report-height";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Whether the first-visit opening shows (or ?intro asks for it), its height on phones, and dismissing it for good. */
export function useOpening(firstVisit: boolean) {
  const params = useSearchParams();
  const [dismissed, setDismissed] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const open = params.has("intro") || (firstVisit && !dismissed);
  const exit = useExit(open || null);
  const dismiss = useCallback(() => {
    // A cookie, not local storage, so the server renders the right state with no flash.
    // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in older Safari.
    document.cookie = `${INTRO_COOKIE}=1; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
    setDismissed(true);
    const url = new URL(window.location.href);
    if (!url.searchParams.has("intro")) return;
    url.searchParams.delete("intro");
    window.history.replaceState(null, "", url);
  }, []);
  return {
    open,
    shown: exit.shown !== null,
    leaving: exit.leaving,
    onTransitionEnd: exit.onTransitionEnd,
    height,
    setHeight,
    dismiss,
  };
}

/**
 * The first-visit opening: a tarp-blue sheet over the map on phones, the top of the panel on
 * desktop. It is not a dialog, so the map stays usable and focus is never trapped. On phones it
 * slides away; on desktop it folds up, so the list below moves up with it instead of jumping.
 */
export function Opening({
  opening,
  onNearMe,
}: {
  opening: ReturnType<typeof useOpening>;
  onNearMe: () => void;
}) {
  const section = useRef<HTMLElement>(null);
  useReportHeight(section, opening.setHeight);
  const { leaving } = opening;
  return (
    <section
      ref={section}
      aria-labelledby="opening-heading"
      inert={leaving}
      data-leaving={leaving || undefined}
      onTransitionEnd={opening.onTransitionEnd}
      className="band absolute inset-x-0 bottom-0 z-[1150] grid grid-rows-[1fr] rounded-t-lg bg-band text-on-band transition-[translate,opacity] duration-(--dur-sheet-out) ease-(--ease-out) data-leaving:pointer-events-none data-leaving:opacity-0 max-lg:motion-safe:data-leaving:translate-y-full motion-reduce:duration-(--dur-fast) lg:relative lg:z-auto lg:col-start-1 lg:row-start-1 lg:rounded-none lg:transition-[grid-template-rows,opacity] lg:duration-(--dur-base) lg:data-leaving:grid-rows-[0fr] lg:motion-reduce:transition-opacity"
    >
      <div className="relative min-h-0 overflow-hidden px-5 pt-5 pb-[calc(32px+env(safe-area-inset-bottom))] lg:p-8">
        <OpeningOffer onNearMe={onNearMe} onDismiss={opening.dismiss} />
      </div>
    </section>
  );
}

/** What the app offers and the two ways in: the places near the visitor, or the whole map. */
function OpeningOffer({
  onNearMe,
  onDismiss,
}: {
  onNearMe: () => void;
  onDismiss: () => void;
}) {
  const t = useTranslations("opening");
  return (
    <>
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
          onClick={() => {
            onNearMe();
            onDismiss();
          }}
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
    </>
  );
}
