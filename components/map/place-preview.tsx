"use client";

import { ArrowLeft, LoaderCircle, Navigation, Share2, X } from "lucide-react";
import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";
import type { Ref } from "react";
import { DirectionsLink } from "@/components/place/directions-link";
import { PriceBoardRows } from "@/components/place/price-board-rows";
import { PriceTag } from "@/components/place/price-tag";
import { Rating } from "@/components/place/rating";
import { usePlaceText } from "@/components/place/use-place-text";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { priceBoard } from "@/lib/price-board";
import type { MapPlace } from "@/lib/queries/places";

const BOARD_ROWS = 3;

interface PlacePreviewProps {
  place: MapPlace;
  distance: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  onClose: () => void;
  onShare: () => void;
}

/** The selected place on the map: what it costs, how it rates, and the way to the full page. */
export function PlacePreview(props: PlacePreviewProps) {
  const { place } = props;
  const text = usePlaceText();
  return (
    <article
      aria-labelledby={`place-${place.id}`}
      className="px-4 pb-4 lg:px-5"
    >
      <PreviewHeading {...props} />
      <PreviewPrices place={place} />
      {place.topTags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {place.topTags.map((tag) => (
            <li
              key={tag}
              className="flex h-7 items-center rounded-full border border-line bg-bg px-3 text-sm"
            >
              {text.tag(tag)}
            </li>
          ))}
        </ul>
      )}
      <PreviewActions place={place} onShare={props.onShare} />
    </article>
  );
}

/** The place's name with the ways out of the preview, then what kind of place it is and where. */
function PreviewHeading({
  place,
  distance,
  headingRef,
  onClose,
}: PlacePreviewProps) {
  const t = useTranslations("preview");
  const text = usePlaceText();
  const meta = [text.category(place.category), place.area, distance]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        className="-ml-2 flex h-11 items-center gap-2 px-2 text-base font-medium text-brand-text hover:underline max-lg:hidden"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        {t("backToList")}
      </button>
      <div className="flex items-start gap-2 lg:mt-2">
        <h2
          id={`place-${place.id}`}
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 flex-1 pt-2 text-lg font-semibold tracking-[-0.005em] focus:outline-none"
        >
          {place.name}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="pressable -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-bg lg:hidden"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <p className="mt-0.5 text-sm text-muted tabular">{meta}</p>
    </>
  );
}

/** The price tier and rating, then the first lines of the price list. */
function PreviewPrices({ place }: { place: MapPlace }) {
  const t = useTranslations("preview");
  const text = usePlaceText();
  const board = priceBoard(place.priceNotes);
  return (
    <>
      <div className="mt-3 flex items-center gap-3">
        <PriceTag
          range={place.priceRange}
          label={text.priceFull(place.priceRange)}
        />
        <Rating rating={place.rating} reviewCount={place.reviewCount} />
      </div>
      {board.length > 0 ? (
        <div className="mt-4">
          <PriceBoardRows rows={board.slice(0, BOARD_ROWS)} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">{t("noPrices")}</p>
      )}
      {board.length > BOARD_ROWS && (
        <Link
          href={`/places/${place.slug}`}
          className="mt-2 inline-block text-sm text-brand-text underline"
        >
          {t("more", { count: board.length - BOARD_ROWS })}
        </Link>
      )}
    </>
  );
}

function PreviewActions({
  place,
  onShare,
}: {
  place: MapPlace;
  onShare: () => void;
}) {
  const t = useTranslations("preview");
  return (
    <div className="mt-5 flex gap-2">
      <Link
        href={`/places/${place.slug}`}
        className={`${buttonStyles.primary} flex-1`}
      >
        <ViewPlaceLabel />
      </Link>
      <DirectionsLink
        place={place}
        from="map"
        className={buttonStyles.secondary}
      >
        <Navigation aria-hidden="true" />
        {t("directions")}
      </DirectionsLink>
      <button
        type="button"
        onClick={onShare}
        aria-label={t("share")}
        className={`${buttonStyles.secondary} w-12 px-0 lg:w-11`}
      >
        <Share2 aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * View place, with a spinner while the page loads, so a slow network never looks like a dead
 * button. The spinner fades in after a moment, so a fast page never flashes it.
 */
function ViewPlaceLabel() {
  const t = useTranslations("preview");
  const { pending } = useLinkStatus();
  return (
    <>
      {pending && (
        <LoaderCircle
          aria-hidden="true"
          className="animate-spin transition-opacity delay-100 duration-(--dur-fast) starting:opacity-0 motion-reduce:animate-[spin_2s_linear_infinite]"
        />
      )}
      {t("view")}
    </>
  );
}
