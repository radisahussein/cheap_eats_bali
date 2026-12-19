import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/constants";

const isLocale = (value: string | undefined): value is Locale =>
  (LOCALES as readonly (string | undefined)[]).includes(value);

/** The first supported language in an Accept-Language header, by q weight. */
function fromAcceptLanguage(header: string | null): Locale | undefined {
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return {
        language: tag.split("-")[0].toLowerCase(),
        weight: q ? Number(q.trim().slice(2)) : 1,
      };
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight);
  return ranked.find((entry) => isLocale(entry.language))?.language as
    | Locale
    | undefined;
}

/** The saved choice wins, then the browser's languages, then the default. */
export function pickLocale(
  saved: string | undefined,
  acceptLanguage: string | null,
): Locale {
  if (isLocale(saved)) return saved;
  return fromAcceptLanguage(acceptLanguage) ?? DEFAULT_LOCALE;
}
