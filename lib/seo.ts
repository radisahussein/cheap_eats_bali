import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./constants";

/** Canonical and hreflang links for a page that exists in every language; path is "" for the home page. */
export function pageAlternates(
  locale: Locale,
  path = "",
): Metadata["alternates"] {
  return {
    canonical: `/${locale}${path}`,
    languages: {
      ...Object.fromEntries(LOCALES.map((code) => [code, `/${code}${path}`])),
      "x-default": `/${DEFAULT_LOCALE}${path}`,
    },
  };
}
