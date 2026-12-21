"use client";

import { Navigation, Share2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { track } from "@/lib/analytics-events";
import { placeUrl, whatsappUrl } from "@/lib/share";
import { DirectionsLink } from "./directions-link";
import { useSharePlace } from "./use-share-place";

/** Directions and share for a place; the review button of the next part goes beside them. */
export function PlaceActions({
  place,
  shareButton,
  siteUrl,
}: {
  place: {
    id: string;
    slug: string;
    name: string;
    area: string;
    lat: number;
    lng: number;
  };
  /** The share test's version: an icon for the phone's share sheet, or a labelled WhatsApp button. */
  shareButton: string;
  siteUrl: string;
}) {
  const t = useTranslations("preview");
  const toast = useToast();
  const share = useSharePlace(toast.show);

  return (
    <div className="flex gap-2">
      <DirectionsLink
        place={place}
        from="place_page"
        className={`${buttonStyles.secondary} flex-1`}
      >
        <Navigation aria-hidden="true" />
        {t("directions")}
      </DirectionsLink>
      {shareButton === "whatsapp" ? (
        <WhatsappShare place={place} siteUrl={siteUrl} />
      ) : (
        <button
          type="button"
          onClick={() => share(place)}
          aria-label={t("share")}
          className={`${buttonStyles.secondary} w-12 px-0 lg:w-11`}
        >
          <Share2 aria-hidden="true" />
        </button>
      )}
      {toast.view}
    </div>
  );
}

/** The labelled WhatsApp button of the share test: a message with the place's tagged link, and the tap counted. */
function WhatsappShare({
  place,
  siteUrl,
}: {
  place: { id: string; slug: string; name: string; area: string };
  siteUrl: string;
}) {
  const t = useTranslations("preview");
  const locale = useLocale();
  return (
    <a
      href={whatsappUrl(
        t("whatsappText", {
          name: place.name,
          area: place.area,
          url: placeUrl(siteUrl, locale, place.slug),
        }),
      )}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        track("share_tapped", {
          place_id: place.id,
          area: place.area,
          method: "whatsapp",
        })
      }
      className={`${buttonStyles.secondary} flex-1`}
    >
      <Share2 aria-hidden="true" />
      {t("shareWhatsapp")}
    </a>
  );
}
