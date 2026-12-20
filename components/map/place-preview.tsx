"use client";

import { ArrowLeft, Navigation, Share2, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Ref } from "react";
import { PriceTag } from "@/components/place/price-tag";
import { Rating } from "@/components/place/rating";
import { usePlaceText } from "@/components/place/use-place-text";
import { buttonStyles } from "@/components/ui/styles";
import { DIRECTIONS_URL } from "@/lib/constants";
import { priceBoard } from "@/lib/price-board";
import type { MapPlace } from "@/lib/queries/places";

const BOARD_ROWS = 3;

/** The selected place on the map: what it costs, how it rates, and the way to the full page. */
export function PlacePreview({
  place,
  distance,
  headingRef,
  onClose,
  onShare,
}: {
  place: MapPlace;
  distance: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  onClose: () => void;
  onShare: () => void;
}) {
  const t = useTranslations("preview");
  const text = usePlaceText();
  const board = priceBoard(place.priceNotes);
  const meta = [text.category(place.category), place.area, distance]
    .filter(Boolean)
    .join(" · ");
  const directions = `${DIRECTIONS_URL}&query=${place.lat},${place.lng}`;

  return (
    <article
      aria-labelledby={`place-${place.id}`}
      className="px-4 pb-4 lg:px-5"
    >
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
      <div className="mt-3 flex items-center gap-3">
        <PriceTag
          range={place.priceRange}
          label={text.priceFull(place.priceRange)}
        />
        <Rating rating={place.rating} reviewCount={place.reviewCount} />
      </div>

      {board.length > 0 ? (
        <ul className="mt-4">
          {board.slice(0, BOARD_ROWS).map((row, index) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: price lines can repeat, and the list never reorders.
              key={index}
              className="flex items-baseline gap-3 border-b border-dashed border-line py-[3px] text-md"
            >
              <span className="min-w-0 flex-1">{row.item}</span>
              {row.price && (
                <span className="font-semibold whitespace-nowrap tabular">
                  {row.price}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">{t("noPrices")}</p>
      )}
      {board.length > BOARD_ROWS && (
        <Link
          href={`/places/${place.id}`}
          className="mt-2 inline-block text-sm text-brand-text underline"
        >
          {t("more", { count: board.length - BOARD_ROWS })}
        </Link>
      )}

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

      <div className="mt-5 flex gap-2">
        <Link
          href={`/places/${place.id}`}
          className={`${buttonStyles.primary} flex-1`}
        >
          {t("view")}
        </Link>
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles.secondary}
        >
          <Navigation aria-hidden="true" />
          {t("directions")}
        </a>
        <button
          type="button"
          onClick={onShare}
          aria-label={t("share")}
          className={`${buttonStyles.secondary} w-12 px-0 lg:w-11`}
        >
          <Share2 aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
