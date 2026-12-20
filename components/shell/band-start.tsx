"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { usePlaceFilters } from "@/components/map/filters-context";

// Typing searches once the visitor pauses, and only from two letters; Enter searches at once.
const TYPING_PAUSE_MS = 300;
const MIN_QUERY_LENGTH = 2;

/** The band's start: the wordmark, and on the map the search field, which takes its place on phones. */
export function BandStart() {
  const t = useTranslations("shell");
  const onMap = usePathname() === "/";
  return (
    <>
      <Link
        href="/"
        aria-label={t("home")}
        className={`font-display text-2xl leading-none font-bold tracking-[0.01em] uppercase ${onMap ? "max-lg:hidden" : ""}`}
      >
        Cheap Eats Bali
      </Link>
      {onMap && <SearchField />}
      <div className={`flex-1 ${onMap ? "max-lg:hidden" : ""}`} />
    </>
  );
}

/** The typed query: replaced when something else changes the search, and sent after a typing pause. */
function useTypedSearch() {
  const input = useRef<HTMLInputElement>(null);
  const { filters, apply, sendSearch } = usePlaceFilters();
  const [text, setText] = useState(filters.q);
  // The last query this field sent; any other change (Back, a shared link) replaces what is typed.
  const sent = useRef(filters.q);
  const latest = useRef(filters);
  latest.current = filters;

  useEffect(() => {
    if (filters.q === sent.current) return;
    sent.current = filters.q;
    setText(filters.q);
  }, [filters.q]);

  function search(query: string) {
    if (query === latest.current.q) return;
    sent.current = query;
    apply({ ...latest.current, q: query });
  }

  // search reads the newest filters through a ref, so only the typed text restarts the pause.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see the line above
  useEffect(() => {
    const query = text.trim();
    if (query.length > 0 && query.length < MIN_QUERY_LENGTH) return;
    const timer = setTimeout(() => search(query), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  function submit() {
    sent.current = text.trim();
    sendSearch(text.trim());
    // Closing the phone's keyboard uncovers the results the search opens.
    input.current?.blur();
  }

  function clear() {
    setText("");
    search("");
    input.current?.focus();
  }

  return { input, text, setText, submit, clear };
}

function SearchField() {
  const t = useTranslations("search");
  const id = useId();
  const { input, text, setText, submit, clear } = useTypedSearch();

  return (
    <search className="relative min-w-0 flex-1 lg:w-[440px] lg:flex-none">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor={id} className="sr-only">
          {t("label")}
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 size-5 text-muted"
        />
        <input
          ref={input}
          id={id}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("placeholder")}
          className="h-11 w-full rounded-md bg-surface pr-11 pl-10 text-base text-text placeholder:text-placeholder [&::-webkit-search-cancel-button]:appearance-none"
        />
        {text && (
          <button
            type="button"
            aria-label={t("clear")}
            onClick={clear}
            className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-md text-muted"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        )}
      </form>
    </search>
  );
}
