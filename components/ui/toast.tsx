"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

export interface ToastMessage {
  /** Success and info toasts leave after a few seconds; errors stay until dismissed. */
  tone: "status" | "alert";
  text: string;
  /** A way back, such as Undo; its toast stays a little longer. */
  action?: { label: string; onPress: () => void };
}

const STATUS_MS = 4000;
const ACTION_MS = 6000;

/** One toast at a time, top-centre under the band; a new one replaces the current one. */
export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  const t = useTranslations("toast");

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

  const card = toast && (
    <div className="pointer-events-auto flex max-w-[400px] items-center gap-3 rounded-md border border-raised-border bg-surface-raised py-2 pr-2 pl-4 text-base shadow-2 transition-[opacity,translate] duration-(--dur-toast-in) ease-(--ease-out) starting:opacity-0 motion-safe:starting:-translate-y-full motion-reduce:duration-(--dur-fast)">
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
    </div>
  );
  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-[1400] flex justify-center px-4">
      {/* The status region stays mounted so screen readers announce text put into it. */}
      <div role="status" className="contents">
        {toast?.tone === "status" && card}
      </div>
      {toast?.tone === "alert" && (
        <div role="alert" className="contents">
          {card}
        </div>
      )}
    </div>
  );
}
