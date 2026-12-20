"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { Toast, type ToastMessage } from "@/components/ui/toast";

/** A toast for the place page's buttons: say() confirms, fail() reports a change that did not save. */
export function useSaveToast() {
  const t = useTranslations("community");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const dismiss = useCallback(() => setToast(null), []);
  return {
    say: (text: string) => setToast({ tone: "status", text }),
    fail: (text = t("notSaved")) => setToast({ tone: "alert", text }),
    toast: <Toast toast={toast} onDismiss={dismiss} />,
  };
}

export const signInUrl = (placeId: string) =>
  `/sign-in?redirect_url=${encodeURIComponent(`/places/${placeId}`)}`;
