"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ToastMessage } from "@/components/ui/toast";
import { sharePlace } from "@/lib/share";

/** Shares a place, then says whether its link was copied, or that copying failed. */
export function useSharePlace(onToast: (toast: ToastMessage) => void) {
  const t = useTranslations("preview");
  const locale = useLocale();
  return async (place: {
    id: string;
    slug: string;
    name: string;
    area: string;
  }) => {
    const outcome = await sharePlace(place, locale);
    if (outcome === "copied")
      onToast({ tone: "status", text: t("linkCopied") });
    if (outcome === "failed") onToast({ tone: "alert", text: t("copyFailed") });
  };
}
