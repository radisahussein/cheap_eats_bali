"use client";

import { Plus, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { usePlaceText } from "@/components/place/use-place-text";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import type { Cuisine } from "@/lib/constants";
import { NO_FILTERS, type PlaceFilters } from "@/lib/validations/place-filters";
import { usePlaceFilters } from "./filters-context";

// A search that finds nothing offers these instead: the cuisines most of Bali's cheap places serve.
const SEARCH_INSTEAD: Cuisine[] = ["bali", "padang", "bakso_mie"];

const filterChip =
  "pressable flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-medium";

/** Each empty result teaches the next step: add a place, widen the search, or drop a filter. */
export function EmptyState({ filters }: { filters: PlaceFilters }) {
  const t = useTranslations("home");
  const chips = useActiveFilterChips(filters);
  if (filters.q) return <NoSearchMatch filters={filters} />;
  if (chips.length > 0) return <NoMatch chips={chips} />;
  return (
    <div className="px-4 py-5 lg:px-5">
      <p className="text-md font-semibold">{t("emptyTitle")}</p>
      <p className="mt-1 text-base text-muted">{t("emptyBody")}</p>
      <AddPlace />
    </div>
  );
}

function AddPlace() {
  const t = useTranslations("nav");
  return (
    <Link
      href="/submit"
      prefetch={false}
      className={`${buttonStyles.primary} mt-5`}
    >
      <Plus aria-hidden="true" />
      {t("addPlace")}
    </Link>
  );
}

/** The heading already says the search found nothing, so this only offers what to try next. */
function NoSearchMatch({ filters }: { filters: PlaceFilters }) {
  const t = useTranslations("home");
  const text = usePlaceText();
  const { apply } = usePlaceFilters();
  return (
    <div className="px-4 py-5 lg:px-5">
      <p className="text-base text-muted">{t("noSearchBody")}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {SEARCH_INSTEAD.map((cuisine) => (
          <li key={cuisine}>
            <button
              type="button"
              onClick={() => apply({ ...filters, q: "", cuisine: [cuisine] })}
              className={`${filterChip} border-line-strong bg-surface text-text hover:bg-bg`}
            >
              {text.cuisine(cuisine)}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-base text-muted">{t("noSearchAdd")}</p>
      <AddPlace />
    </div>
  );
}

interface FilterChip {
  key: string;
  label: string;
  without: PlaceFilters;
}

function NoMatch({ chips }: { chips: FilterChip[] }) {
  const t = useTranslations("home");
  const { apply } = usePlaceFilters();
  return (
    <div className="px-4 py-5 lg:px-5">
      <p className="text-md font-semibold">{t("noMatchTitle")}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li key={chip.key}>
            <button
              type="button"
              aria-label={t("removeFilter", { name: chip.label })}
              onClick={() => apply(chip.without)}
              className={`${filterChip} border-brand bg-brand-tint pr-2.5 text-brand-tint-text hover:bg-brand-tint/70`}
            >
              {chip.label}
              <X aria-hidden="true" className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => apply(NO_FILTERS)}
        className={`${buttonStyles.secondary} mt-5`}
      >
        {t("clearAllFilters")}
      </button>
    </div>
  );
}

type ListFilter = "price" | "category" | "cuisine" | "tags";

/** One chip per filter that is on, each pressing back to the filters without it. */
function useActiveFilterChips(filters: PlaceFilters): FilterChip[] {
  const text = usePlaceText();
  const t = useTranslations("filters");
  const format = useFormatter();
  const each = <K extends ListFilter>(
    key: K,
    label: (value: PlaceFilters[K][number]) => string,
  ) =>
    (filters[key] as PlaceFilters[K][number][]).map((value) => ({
      key: `${key}-${value}`,
      label: label(value),
      without: {
        ...filters,
        [key]: (filters[key] as PlaceFilters[K][number][]).filter(
          (item) => item !== value,
        ),
      },
    }));
  const one = (key: "area" | "minRating", label: string) =>
    filters[key]
      ? [{ key, label, without: { ...filters, [key]: undefined } }]
      : [];
  return [
    ...each("price", text.priceFull),
    ...each("category", text.category),
    ...one("area", filters.area ?? ""),
    ...one(
      "minRating",
      `${t("minRating")} ${format.number(filters.minRating ?? 0)}+`,
    ),
    ...each("cuisine", text.cuisine),
    ...each("tags", text.tag),
  ];
}
