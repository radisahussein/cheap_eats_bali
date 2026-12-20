"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useExit } from "./use-exit";

export interface ToastMessage {
  /** Success and info toasts leave after a few seconds; errors stay until dismissed. */
  tone: "status" | "alert";
  text: string;
  /** A way back, such as Undo; its toast stays a little longer. */
  action?: { label: string; onPress: () => void };
}

/**
 * Where a toast sits on a phone. Pages that scroll put it at the bottom, clear of the title the page opens on and
 * in reach of its button; the map screens and the open tag editor keep it at the top, because their bottom holds
 * the main actions.
 * Wider screens always show it top-centre under the band.
 */
export type ToastEdge = "top" | "bottom";

const STATUS_MS = 4000;
const ACTION_MS = 6000;
/** How far, in pixels, a swipe must carry the toast towards its edge to dismiss it. */
const SWIPE_DISMISS = 24;

/** The band scrolls away on long pages, so the toast measures where it ends and otherwise sits at the top of the screen. */
function useBandBottom(active: boolean) {
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    if (!active) return;
    const band = document.querySelector("header.band");
    const measure = () =>
      setBottom(Math.max(0, band?.getBoundingClientRect().bottom ?? 0));
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [active]);
  return bottom;
}

/** Swiping the toast towards the screen edge it sits on dismisses it; a shorter swipe lets it settle back. */
function useSwipeAway(onDismiss: () => void) {
  const start = useRef<{ y: number; down: boolean } | null>(null);
  const [offset, setOffset] = useState(0);
  const end = () => {
    if (start.current === null) return;
    start.current = null;
    setOffset(0);
    if (Math.abs(offset) > SWIPE_DISMISS) onDismiss();
  };
  return {
    offset,
    handlers: {
      onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
        if ((event.target as Element).closest("button")) return;
        const { top } = event.currentTarget.getBoundingClientRect();
        start.current = {
          y: event.clientY,
          down: top > window.innerHeight / 2,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: (event: React.PointerEvent) => {
        if (start.current === null) return;
        const moved = event.clientY - start.current.y;
        setOffset(start.current.down ? Math.max(0, moved) : Math.min(0, moved));
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}

/** Status toasts leave on their own; the clock stops while the tab is hidden, so nobody misses a toast they never saw. */
function useAutoDismiss(toast: ToastMessage | null, onDismiss: () => void) {
  useEffect(() => {
    if (toast?.tone !== "status") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const restart = () => {
      clearTimeout(timer);
      if (!document.hidden)
        timer = setTimeout(onDismiss, toast.action ? ACTION_MS : STATUS_MS);
    };
    restart();
    document.addEventListener("visibilitychange", restart);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [toast, onDismiss]);
}

/** A screen's toast: show() replaces the current one, and view renders it. */
export function useToast(edge: ToastEdge = "bottom") {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const dismiss = useCallback(() => setToast(null), []);
  return {
    show: setToast as (toast: ToastMessage) => void,
    view: <Toast toast={toast} onDismiss={dismiss} edge={edge} />,
  };
}

const PLACE = {
  top: "top-(--toast-top)",
  bottom:
    "bottom-[calc(env(safe-area-inset-bottom)+1rem)] lg:bottom-auto lg:top-(--toast-top)",
};
/** The card slides in from, and out to, the edge it sits on. */
const SLIDE = {
  top: "motion-safe:starting:-translate-y-full motion-safe:data-leaving:-translate-y-full",
  bottom:
    "max-lg:motion-safe:starting:translate-y-full max-lg:motion-safe:data-leaving:translate-y-full lg:motion-safe:starting:-translate-y-full lg:motion-safe:data-leaving:-translate-y-full",
};

/** One toast at a time; a new one replaces the current one. */
export function Toast({
  toast,
  onDismiss,
  edge = "bottom",
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
  edge?: ToastEdge;
}) {
  const { shown, leaving, onTransitionEnd } = useExit(toast);
  const bandBottom = useBandBottom(shown !== null);
  const swipe = useSwipeAway(onDismiss);
  useAutoDismiss(toast, onDismiss);

  const card = shown && (
    <div
      {...swipe.handlers}
      data-leaving={leaving || undefined}
      data-dragging={swipe.offset !== 0 || undefined}
      onTransitionEnd={onTransitionEnd}
      style={swipe.offset ? { translate: `0 ${swipe.offset}px` } : undefined}
      className={`pointer-events-auto flex max-w-[400px] touch-none items-center gap-3 rounded-md border border-raised-border bg-surface-raised py-2 pr-2 pl-4 text-base shadow-2 transition-[opacity,translate] duration-(--dur-toast-in) ease-(--ease-out) starting:opacity-0 data-leaving:pointer-events-none data-leaving:opacity-0 data-leaving:duration-(--dur-toast-out) motion-reduce:duration-(--dur-fast) data-dragging:transition-none ${SLIDE[edge]}`}
    >
      <ToastContent toast={shown} onDismiss={onDismiss} />
    </div>
  );
  return (
    <div
      style={
        {
          "--toast-top": `max(calc(env(safe-area-inset-top) + 0.5rem), ${bandBottom + 8}px)`,
        } as React.CSSProperties
      }
      className={`pointer-events-none fixed inset-x-0 z-[1400] flex justify-center px-4 ${PLACE[edge]}`}
    >
      {/* The status region stays mounted so screen readers announce text put into it. */}
      <div role="status" className="contents">
        {shown?.tone === "status" && card}
      </div>
      {shown?.tone === "alert" && (
        <div role="alert" className="contents">
          {card}
        </div>
      )}
    </div>
  );
}

function ToastContent({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: () => void;
}) {
  const t = useTranslations("toast");
  return (
    <>
      {toast.tone === "alert" ? (
        <CircleAlert
          aria-hidden="true"
          className="size-5 shrink-0 text-danger"
        />
      ) : (
        <CircleCheck
          aria-hidden="true"
          className="size-5 shrink-0 text-success"
        />
      )}
      <p className="flex-1">{toast.text}</p>
      {toast.action && (
        <button
          type="button"
          onClick={toast.action.onPress}
          className="pressable h-9 shrink-0 rounded-md px-2 font-semibold text-brand-text hover:bg-bg"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("dismiss")}
        className="pressable flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-bg"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </>
  );
}
