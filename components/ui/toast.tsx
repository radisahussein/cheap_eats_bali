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

const STATUS_MS = 4000;
const ACTION_MS = 6000;
/** How far up, in pixels, a swipe must carry the toast to dismiss it. */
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

/** Swiping the toast up dismisses it; a shorter swipe lets it settle back. */
function useSwipeUp(onDismiss: () => void) {
  const start = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  const end = () => {
    if (start.current === null) return;
    start.current = null;
    setOffset(0);
    if (offset < -SWIPE_DISMISS) onDismiss();
  };
  return {
    offset,
    handlers: {
      onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
        if ((event.target as Element).closest("button")) return;
        start.current = event.clientY;
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: (event: React.PointerEvent) => {
        if (start.current !== null)
          setOffset(Math.min(0, event.clientY - start.current));
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}

/** A screen's toast: show() replaces the current one, and view renders it. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const dismiss = useCallback(() => setToast(null), []);
  return {
    show: setToast as (toast: ToastMessage) => void,
    view: <Toast toast={toast} onDismiss={dismiss} />,
  };
}

/** One toast at a time, top-centre under the band; a new one replaces the current one. */
export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  const t = useTranslations("toast");
  const { shown, leaving, onTransitionEnd } = useExit(toast);
  const bandBottom = useBandBottom(shown !== null);
  const swipe = useSwipeUp(onDismiss);

  useEffect(() => {
    if (toast?.tone !== "status") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The clock stops while the tab is hidden, so nobody misses a toast they never saw.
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

  const card = shown && (
    <div
      {...swipe.handlers}
      data-leaving={leaving || undefined}
      data-dragging={swipe.offset < 0 || undefined}
      onTransitionEnd={onTransitionEnd}
      style={swipe.offset ? { translate: `0 ${swipe.offset}px` } : undefined}
      className="pointer-events-auto flex max-w-[400px] touch-none items-center gap-3 rounded-md border border-raised-border bg-surface-raised py-2 pr-2 pl-4 text-base shadow-2 transition-[opacity,translate] duration-(--dur-toast-in) ease-(--ease-out) starting:opacity-0 motion-safe:starting:-translate-y-full data-leaving:pointer-events-none data-leaving:opacity-0 data-leaving:duration-(--dur-toast-out) motion-safe:data-leaving:-translate-y-full motion-reduce:duration-(--dur-fast) data-dragging:transition-none"
    >
      {shown.tone === "alert" ? (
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
      <p className="flex-1">{shown.text}</p>
      {shown.action && (
        <button
          type="button"
          onClick={shown.action.onPress}
          className="pressable h-9 shrink-0 rounded-md px-2 font-semibold text-brand-text hover:bg-bg"
        >
          {shown.action.label}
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
    </div>
  );
  return (
    <div
      style={{
        top: `max(calc(env(safe-area-inset-top) + 0.5rem), ${bandBottom + 8}px)`,
      }}
      className="pointer-events-none fixed inset-x-0 z-[1400] flex justify-center px-4"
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
