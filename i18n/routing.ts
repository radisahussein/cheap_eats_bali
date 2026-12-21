import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "@/lib/constants";

/**
 * Every page lives under /en or /id, so each language has its own address for search engines and shared links.
 * No locale cookie: the address is the choice, and a bare "/" follows the browser's Accept-Language.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  localeCookie: false,
});
