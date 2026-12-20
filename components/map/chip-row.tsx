"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Check, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { usePlaceText } from "@/components/place/use-place-text";
import { PRICE_RANGES } from "@/lib/constants";
import type { PlaceFilters } from "@/lib/validations/place-filters";
import { FilterPanel, toggled } from "./filter-panel";
import { usePlaceFilters } from "./filters-context";

const chip =
  "pressable relative flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-transparent bg-surface px-3.5 text-[15px] font-medium text-text shadow-1 before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] not-aria-pressed:hover:bg-bg";

/** How many filters inside the panel are on; the price chips show their own state. */
export function panelFilterCount(filters: PlaceFilters): number {
  return (
    filters.category.length +
    (filters.area ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    filters.cuisine.length +
    filters.tags.length
  );
}

/** The Filter button and the four price chips that float over the map. */
export function ChipRow({
  areas,
  resultCount,
  open,
  onOpenChange,
}: {
  areas: string[];
  resultCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("filters");
  const text = usePlaceText();
  const { filters, apply } = usePlaceFilters();
  const trigger = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(
    null,
  );
  const active = panelFilterCount(filters);

  function changeOpen(next: boolean) {
    const rect = trigger.current?.getBoundingClientRect();
    if (next && rect) setAnchor({ top: rect.bottom + 8, left: rect.left });
    onOpenChange(next);
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-[1000] lg:top-4 lg:right-auto lg:left-4">
      <div className="pointer-events-auto flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] max-lg:[mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] max-lg:pr-6 lg:px-0">
        <Dialog.Root open={open} onOpenChange={changeOpen}>
          <Dialog.Trigger ref={trigger} className={chip}>
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            {t("open")}
            {active > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="flex size-5 items-center justify-center rounded-full bg-brand text-xs font-semibold text-on-brand tabular"
                >
                  {active}
                </span>
                {/* The comma keeps the count apart from the label when it is read aloud. */}
                <span className="sr-only">
                  , {t("active", { count: active })}
                </span>
              </>
            )}
          </Dialog.Trigger>
          <FilterPanel
            areas={areas}
            resultCount={resultCount}
            anchor={anchor}
          />
        </Dialog.Root>
        <fieldset className="flex gap-2">
          <legend className="sr-only">{t("price")}</legend>
          {PRICE_RANGES.map((range) => {
            const pressed = filters.price.includes(range);
            return (
              <button
                key={range}
                type="button"
                aria-pressed={pressed}
                onClick={() =>
                  apply({ ...filters, price: toggled(filters.price, range) })
                }
                className={`${chip} tabular aria-pressed:border-brand aria-pressed:bg-brand-tint aria-pressed:pl-2.5 aria-pressed:text-brand-tint-text`}
              >
                {pressed && <Check aria-hidden="true" className="size-4" />}
                {text.priceShort(range)}
              </button>
            );
          })}
        </fieldset>
      </div>
    </div>
  );
}
