"use client";

import { Navigation, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { DIRECTIONS_URL } from "@/lib/constants";
import { useSharePlace } from "./use-share-place";

/** Directions and share for a place; the review button of the next part goes beside them. */
export function PlaceActions({
  place,
}: {
  place: { id: string; name: string; lat: number; lng: number };
}) {
  const t = useTranslations("preview");
  const toast = useToast();
  const share = useSharePlace(toast.show);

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
        onClick={() => share(place)}
        aria-label={t("share")}
        className={`${buttonStyles.secondary} w-12 px-0 lg:w-11`}
      >
        <Share2 aria-hidden="true" />
      </button>
      {toast.view}
    </div>
  );
}
