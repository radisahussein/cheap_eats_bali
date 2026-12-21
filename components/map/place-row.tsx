"use client";

import { useState } from "react";
import { PriceTag } from "@/components/place/price-tag";
import { Rating } from "@/components/place/rating";
import { usePlaceText } from "@/components/place/use-place-text";
import { priceBoard } from "@/lib/price-board";
import type { MapPlace } from "@/lib/queries/places";
import type { SelectPlace } from "./use-place-selection";

/** The place a pointer rests on, lit on both the map and the list. */
export interface Highlight {
  id: string | null;
  set: (id: string | null) => void;
}

export function useHighlight(): Highlight {
  const [id, set] = useState<string | null>(null);
  return { id, set };
}

interface PlaceRowProps {
  place: MapPlace;
  distance: string | null;
  selected: boolean;
  highlighted: boolean;
  onSelect: SelectPlace;
  onHighlight: (id: string | null) => void;
}

/** One result in the list: the whole row selects the place, like pressing its pin. */
export function PlaceRow({ place, distance, ...row }: PlaceRowProps) {
  const text = usePlaceText();
  const meta = [text.category(place.category), place.area, distance]
    .filter(Boolean)
    .join(" · ");
  const prices = priceBoard(place.priceNotes)
    .slice(0, 2)
    .map((row) => (row.price ? `${row.item} ${row.price}` : row.item))
    .join(" · ");

  return (
    <li className="border-b border-line">
      <button
        type="button"
        aria-current={row.selected || undefined}
        data-highlighted={row.highlighted || undefined}
        onClick={() => row.onSelect(place.id, "list")}
        onMouseEnter={() => row.onHighlight(place.id)}
        onMouseLeave={() => row.onHighlight(null)}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors duration-(--dur-fast) hover:bg-bg data-highlighted:bg-bg aria-[current]:bg-brand-tint aria-[current]:shadow-[inset_0_0_0_2px_var(--brand)] lg:px-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-md font-semibold">{place.name}</span>
          <span className="block text-sm text-muted tabular">{meta}</span>
          {prices && (
            <span className="mt-1 block truncate text-base">{prices}</span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
          <PriceTag
            range={place.priceRange}
            label={text.priceShort(place.priceRange)}
          />
          <Rating rating={place.rating} reviewCount={place.reviewCount} />
        </span>
      </button>
    </li>
  );
}
