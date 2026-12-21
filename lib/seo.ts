import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./constants";

/** What every page's link preview says about the site; a page that sets its own openGraph replaces the layout's, so it spreads this in. */
export const openGraphBase = (locale: Locale) =>
  ({
    type: "website",
    siteName: "Cheap Eats Bali",
    locale: locale === "id" ? "id_ID" : "en_US",
  }) as const;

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
