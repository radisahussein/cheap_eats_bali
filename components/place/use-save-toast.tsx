"use client";

import { useTranslations } from "next-intl";
import { type ToastEdge, useToast } from "@/components/ui/toast";

/** A toast for the place page's buttons: say() confirms, fail() reports a change that did not save. */
export function useSaveToast(edge?: ToastEdge) {
  const t = useTranslations("community");
  const toast = useToast(edge);
  return {
    say: (text: string) => toast.show({ tone: "status", text }),
    fail: (text = t("notSaved")) => toast.show({ tone: "alert", text }),
    toast: toast.view,
  };
}

export const signInUrl = (placeId: string) =>
  `/sign-in?redirect_url=${encodeURIComponent(`/places/${placeId}`)}`;
