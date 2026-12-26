"use client";

import { useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { useRouter } from "@/i18n/navigation";
import { track } from "@/lib/analytics-events";
import {
  changedFilters,
  type PlaceFilters,
  parsePlaceFilters,
  placeFiltersToSearch,
} from "@/lib/validations/place-filters";

interface FiltersState {
  /** The filters in the URL, which the places on screen match. */
  committed: PlaceFilters;
  /** The filters as the visitor last set them, ahead of the server's answer. */
  filters: PlaceFilters;
  /** True while the server ranks the places for the newest filters. */
  pending: boolean;
  apply: (next: PlaceFilters) => void;
  /** Counts searches the visitor sent with Enter, which ask to see the results. */
  searchesSent: number;
  sendSearch: (q: string) => void;
}

const FiltersContext = createContext<FiltersState | null>(null);

/**
 * Map filters and the search live in the URL, so a filtered view can be shared and survives Back.
 * The band's search field and the map's chips both build on the newest filters, even mid-request.
 */
export function PlaceFiltersProvider({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const router = useRouter();
  const committed = useMemo(() => parsePlaceFilters(params), [params]);
  const [filters, setOptimistic] = useOptimistic(committed);
  const [pending, startTransition] = useTransition();
  const [searchesSent, setSearchesSent] = useState(0);

  const apply = useCallback(
    (next: PlaceFilters) =>
      startTransition(() => {
        setOptimistic(next);
        if (next.q === committed.q) {
          track("filter_used", {
            filter: changedFilters(committed, next).join(",") || "cleared",
          });
        }
        const search = placeFiltersToSearch(next);
        // Replace, not push: Back leaves the map instead of stepping through every chip press.
        router.replace(search ? `/map?${search}` : "/map", { scroll: false });
      }),
    [router, setOptimistic, committed],
  );

  const sendSearch = useCallback(
    (q: string) => {
      if (q !== filters.q) apply({ ...filters, q });
      setSearchesSent((count) => count + 1);
    },
    [filters, apply],
  );

  const value = useMemo(
    () => ({ committed, filters, pending, apply, searchesSent, sendSearch }),
    [committed, filters, pending, apply, searchesSent, sendSearch],
  );
  return <FiltersContext value={value}>{children}</FiltersContext>;
}

export function usePlaceFilters(): FiltersState {
  const value = use(FiltersContext);
  if (!value) {
    throw new Error("usePlaceFilters must be used inside PlaceFiltersProvider");
  }
  return value;
}
