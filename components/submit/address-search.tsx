"use client";

import { CircleAlert, LoaderCircle, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import type { LatLng } from "@/lib/geo";
import { type AddressResult, searchAddress } from "@/lib/geocode";

type State =
  | { status: "idle" | "searching" | "failed" }
  | { status: "done"; query: string; results: AddressResult[] };

/**
 * Finds a street, market or landmark in Bali and moves the map there. It searches on Enter or the button only:
 * Nominatim's usage policy does not allow searching as people type.
 */
export function AddressSearch({
  geocoderUrl,
  onPick,
}: {
  geocoderUrl: string;
  onPick: (point: LatLng) => void;
}) {
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const searching = state.status === "searching";

  async function search(event: FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (!text || searching) return;
    setState({ status: "searching" });
    try {
      const results = await searchAddress(geocoderUrl, text, locale);
      setState({ status: "done", query: text, results });
    } catch {
      setState({ status: "failed" });
    }
  }

  function pick(result: AddressResult) {
    onPick({ lat: result.lat, lng: result.lng });
    setState({ status: "idle" });
  }

  return (
    <search className="absolute inset-x-4 top-4 z-[1100] lg:right-auto lg:left-6 lg:w-[400px]">
      <SearchBox
        query={query}
        onQuery={setQuery}
        searching={searching}
        onSearch={search}
        onEscape={() => setState({ status: "idle" })}
      />
      <AddressAnswer state={state} onPick={pick} />
    </search>
  );
}

function SearchBox({
  query,
  onQuery,
  searching,
  onSearch,
  onEscape,
}: {
  query: string;
  onQuery: (query: string) => void;
  searching: boolean;
  onSearch: (event: FormEvent) => void;
  onEscape: () => void;
}) {
  const t = useTranslations("submit");
  return (
    <form
      onSubmit={onSearch}
      onKeyDown={(event) => event.key === "Escape" && onEscape()}
      className="relative rounded-md shadow-2"
    >
      <label htmlFor="address-search" className="sr-only">
        {t("addressSearch")}
      </label>
      <input
        id="address-search"
        type="search"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder={t("addressSearch")}
        enterKeyHint="search"
        autoComplete="off"
        maxLength={200}
        className="h-12 w-full rounded-md bg-surface pr-12 pl-3 text-base text-text placeholder:text-placeholder [&::-webkit-search-cancel-button]:appearance-none"
      />
      <button
        type="submit"
        aria-label={t("addressSearchButton")}
        aria-busy={searching}
        className="pressable absolute top-0 right-0 flex size-12 items-center justify-center rounded-md text-brand-text hover:bg-brand-tint"
      >
        {searching ? (
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
        ) : (
          <Search aria-hidden="true" className="size-5" />
        )}
      </button>
    </form>
  );
}

/** What the last search found, said once to screen readers; nothing while idle or searching. */
function AddressAnswer({
  state,
  onPick,
}: {
  state: State;
  onPick: (result: AddressResult) => void;
}) {
  const t = useTranslations("submit");
  return (
    <>
      <p role="status" className="sr-only">
        {state.status === "done" &&
          t("addressResults", { count: state.results.length })}
      </p>
      {state.status === "done" &&
        (state.results.length > 0 ? (
          <ul className="mt-2 max-h-[45dvh] overflow-y-auto rounded-md bg-surface py-1 shadow-2">
            {state.results.map((result) => (
              <li key={`${result.lat},${result.lng}`}>
                <button
                  type="button"
                  onClick={() => onPick(result)}
                  className="flex min-h-12 w-full flex-col justify-center px-3 py-2 text-left hover:bg-brand-tint focus-visible:bg-brand-tint"
                >
                  <span className="text-base font-semibold">{result.name}</span>
                  {result.detail && (
                    <span className="text-sm text-muted">{result.detail}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 rounded-md bg-surface p-3 text-sm shadow-2">
            {t("addressNone", { query: state.query })}
          </p>
        ))}
      {state.status === "failed" && (
        <p
          role="alert"
          className="mt-2 flex items-center gap-2 rounded-md bg-surface p-3 text-sm text-danger shadow-2"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {t("addressFailed")}
        </p>
      )}
    </>
  );
}
