"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { type CSSProperties, type ReactNode, useId } from "react";
import { usePlaceText } from "@/components/place/use-place-text";
import { buttonStyles } from "@/components/ui/styles";
import { ToggleChip } from "@/components/ui/toggle-chip";
import {
  CATEGORIES,
  CUISINES,
  MIN_RATINGS,
  PLACE_TAG_GROUPS,
} from "@/lib/constants";
import type { PlaceFilters } from "@/lib/validations/place-filters";
import { usePlaceFilters } from "./filters-context";

/** Flips one value in a list filter, keeping the rest in order. */
export function toggled<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

/** Everything but the price chips and the search, which live outside the panel. */
export function clearPanel(filters: PlaceFilters): PlaceFilters {
  return {
    ...filters,
    category: [],
    area: undefined,
    minRating: undefined,
    cuisine: [],
    tags: [],
  };
}

/**
 * The filter panel: a bottom-sheet dialog on phones and a panel under the Filter chip on desktop.
 * Filters apply as they change; the footer button shows the live count and closes the panel.
 */
export function FilterPanel({
  areas,
  resultCount,
  anchor,
}: {
  areas: string[];
  resultCount: number;
  /** Where the desktop panel opens: just under the Filter chip. */
  anchor: { top: number; left: number } | null;
}) {
  const t = useTranslations("filters");
  const text = usePlaceText();
  const format = useFormatter();
  const { filters, apply } = usePlaceFilters();
  const areaId = useId();
  const position = anchor
    ? ({
        "--top": `${anchor.top}px`,
        "--left": `${anchor.left}px`,
      } as CSSProperties)
    : undefined;

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[1300] bg-black/40 transition-opacity duration-(--dur-sheet-in) starting:opacity-0 lg:bg-transparent" />
      <Dialog.Content
        aria-describedby={undefined}
        style={position}
        className="fixed inset-x-0 bottom-0 z-[1300] flex max-h-[85dvh] flex-col rounded-t-lg border-raised-border bg-surface-raised text-text shadow-2 transition-[opacity,translate,scale] ease-(--ease-drawer) max-lg:duration-(--dur-sheet-in) motion-safe:max-lg:starting:translate-y-full motion-reduce:duration-(--dur-fast) motion-reduce:starting:opacity-0 lg:inset-x-auto lg:top-(--top) lg:bottom-auto lg:left-(--left) lg:max-h-[70vh] lg:w-[360px] lg:origin-top-left lg:rounded-lg lg:border lg:duration-(--dur-base) lg:ease-(--ease-out) lg:starting:opacity-0 motion-safe:lg:starting:scale-96"
      >
        <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-4">
          <Dialog.Title className="text-lg font-semibold">
            {t("title")}
          </Dialog.Title>
          <Dialog.Close
            aria-label={t("close")}
            className="pressable flex size-11 items-center justify-center rounded-full text-muted hover:bg-bg"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
          <Group legend={t("category")}>
            {CATEGORIES.map((category) => (
              <ToggleChip
                key={category}
                pressed={filters.category.includes(category)}
                onToggle={() =>
                  apply({
                    ...filters,
                    category: toggled(filters.category, category),
                  })
                }
              >
                {text.category(category)}
              </ToggleChip>
            ))}
          </Group>

          <div>
            <label htmlFor={areaId} className="text-sm font-medium">
              {t("area")}
            </label>
            <div className="relative mt-2">
              <select
                id={areaId}
                value={filters.area ?? ""}
                onChange={(event) =>
                  apply({ ...filters, area: event.target.value || undefined })
                }
                className="h-12 w-full appearance-none rounded-md border-[1.5px] border-line-strong bg-surface pr-10 pl-3 text-base"
              >
                <option value="">{t("anyArea")}</option>
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 right-3 size-5 text-muted"
              />
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">{t("minRating")}</legend>
            <div className="mt-2 grid grid-cols-4 rounded-md border-[1.5px] border-line-strong p-0.5">
              {[undefined, ...MIN_RATINGS].map((min) => (
                <RatingOption
                  key={min ?? "any"}
                  label={min ? `${format.number(min)}+` : t("anyRating")}
                  checked={filters.minRating === min}
                  onPick={() => apply({ ...filters, minRating: min })}
                />
              ))}
            </div>
          </fieldset>

          <Group legend={t("cuisine")}>
            {CUISINES.map((cuisine) => (
              <ToggleChip
                key={cuisine}
                pressed={filters.cuisine.includes(cuisine)}
                onToggle={() =>
                  apply({
                    ...filters,
                    cuisine: toggled(filters.cuisine, cuisine),
                  })
                }
              >
                {text.cuisine(cuisine)}
              </ToggleChip>
            ))}
          </Group>

          {Object.entries(PLACE_TAG_GROUPS).map(([group, tags]) => {
            const chosen = tags.filter((tag) => filters.tags.includes(tag));
            return (
              <details key={group} className="group border-t border-line pt-4">
                <summary className="flex h-11 cursor-pointer list-none items-center gap-2 text-base font-medium [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">
                    {text.tagGroup(group as keyof typeof PLACE_TAG_GROUPS)}
                  </span>
                  {chosen.length > 0 && (
                    <span className="text-sm text-muted tabular">
                      {t("selected", { count: chosen.length })}
                    </span>
                  )}
                  <ChevronDown
                    aria-hidden="true"
                    className="size-5 text-muted transition-transform duration-(--dur-fast) group-open:rotate-180"
                  />
                </summary>
                <div className="flex flex-wrap gap-2 pt-2 pb-1">
                  {tags.map((tag) => (
                    <ToggleChip
                      key={tag}
                      pressed={filters.tags.includes(tag)}
                      onToggle={() =>
                        apply({ ...filters, tags: toggled(filters.tags, tag) })
                      }
                    >
                      {text.tag(tag)}
                    </ToggleChip>
                  ))}
                </div>
              </details>
            );
          })}
        </div>

        <div className="flex items-center gap-3 border-t border-line px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:pb-3">
          <button
            type="button"
            onClick={() => apply(clearPanel(filters))}
            className="h-11 px-2 text-base font-semibold text-brand-text hover:underline"
          >
            {t("clearAll")}
          </button>
          <Dialog.Close className={`${buttonStyles.primary} flex-1 tabular`}>
            {t("show", { count: resultCount })}
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function RatingOption({
  label,
  checked,
  onPick,
}: {
  label: string;
  checked: boolean;
  onPick: () => void;
}) {
  return (
    <label className="flex h-10 cursor-pointer items-center justify-center rounded-[7px] text-base font-medium tabular transition-colors duration-(--dur-fast) has-checked:bg-brand has-checked:text-on-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus)">
      <input
        type="radio"
        name="min-rating"
        checked={checked}
        onChange={onPick}
        className="sr-only"
      />
      {label}
    </label>
  );
}
