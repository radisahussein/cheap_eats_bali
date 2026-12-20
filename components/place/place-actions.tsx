"use client";

import { Navigation, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/styles";
import { Toast, type ToastMessage } from "@/components/ui/toast";
import { DIRECTIONS_URL } from "@/lib/constants";
import { sharePlace } from "@/lib/share";

/** Directions and share for a place; the review button of the next part goes beside them. */
export function PlaceActions({
  place,
}: {
  place: { id: string; name: string; lat: number; lng: number };
}) {
  const t = useTranslations("preview");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function share() {
    const outcome = await sharePlace(place);
    if (outcome === "copied") {
      setToast({ tone: "status", text: t("linkCopied") });
    } else if (outcome === "failed") {
      setToast({ tone: "alert", text: t("copyFailed") });
    }
  }

  return (
    <div className="flex gap-2">
      <a
        href={`${DIRECTIONS_URL}&query=${place.lat},${place.lng}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${buttonStyles.secondary} flex-1`}
      >
        <Navigation aria-hidden="true" />
        {t("directions")}
      </a>
      <button
        type="button"
        onClick={share}
        aria-label={t("share")}
        className={`${buttonStyles.secondary} w-12 px-0 lg:w-11`}
      >
        <Share2 aria-hidden="true" />
      </button>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
