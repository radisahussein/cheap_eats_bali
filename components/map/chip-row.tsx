"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Check, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePlaceText } from "@/components/place/use-place-text";
import { PRICE_RANGES } from "@/lib/constants";
import type { PlaceFilters } from "@/lib/validations/place-filters";
import { FilterPanel, toggled } from "./filter-panel";
import { usePlaceFilters } from "./filters-context";

// The phone's chip row fades out over its last 24px, so a chip scrolled into view clears the fade.
const FADE_WIDTH = 24;
// The chips look 36px tall; the ::before reaches 5px past the 1px border each way, so a finger
// gets the full 44px target.
const chip =
  "pressable relative flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-transparent bg-surface px-3.5 text-[15px] font-medium text-text shadow-1 before:absolute before:inset-x-0 before:-inset-y-[5px] before:content-[''] not-aria-pressed:hover:bg-bg";

/** How many filters inside the panel are on; the price chips show their own state. */
function panelFilterCount(filters: PlaceFilters): number {
  return (
    filters.category.length +
    (filters.area ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    filters.cuisine.length +
    filters.tags.length
  );
}

/** The Filter button and the four price chips that float over the map. */
export function ChipRow(props: { areas: string[]; resultCount: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-[1000] lg:top-4 lg:right-auto lg:left-4">
      <div className="pointer-events-auto flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] max-lg:[mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] max-lg:pr-6 lg:px-0">
        <FilterButton {...props} />
        <PriceChips />
      </div>
    </div>
  );
}

/** Opens the filter panel beside itself; its badge counts the filters inside the panel. */
function FilterButton({
  areas,
  resultCount,
}: {
  areas: string[];
  resultCount: number;
}) {
  const t = useTranslations("filters");
  const { filters } = usePlaceFilters();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(
    null,
  );
  const active = panelFilterCount(filters);

  function changeOpen(next: boolean) {
    const rect = trigger.current?.getBoundingClientRect();
    if (next && rect) setAnchor({ top: rect.bottom + 8, left: rect.left });
    setOpen(next);
  }

  return (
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
            <span className="sr-only">, {t("active", { count: active })}</span>
          </>
        )}
      </Dialog.Trigger>
      <FilterPanel
        areas={areas}
        resultCount={resultCount}
        anchor={anchor}
        onClose={() => changeOpen(false)}
      />
    </Dialog.Root>
  );
}

/** The price tiers as toggles. A link that arrives with a price on scrolls its chip into view. */
function PriceChips() {
  const t = useTranslations("filters");
  const text = usePlaceText();
  const { filters, apply } = usePlaceFilters();
  const group = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const chip = group.current?.querySelector("[aria-pressed=true]");
    const row = group.current?.parentElement;
    if (!chip || !row) return;
    const hidden =
      chip.getBoundingClientRect().right - row.getBoundingClientRect().right;
    if (hidden > 0) row.scrollLeft += hidden + FADE_WIDTH;
  }, []);
  return (
    <fieldset ref={group} className="flex gap-2">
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
  );
}
