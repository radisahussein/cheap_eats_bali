"use client";

import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/lib/actions/locale";
import { LOCALES } from "@/lib/constants";

const TONES = {
  band: {
    group: "border-on-band-muted/70",
    selected: "bg-on-band text-on-band-button-text",
    idle: "text-on-band hover:bg-band-hover",
  },
  surface: {
    group: "border-line-strong",
    selected: "bg-brand-tint text-brand-tint-text",
    idle: "text-muted hover:bg-bg",
  },
} as const;

/** EN | ID segmented control. The choice is saved in a cookie, so it survives reloads. */
export function LanguageSwitch({
  tone,
  className = "",
}: {
  tone: keyof typeof TONES;
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const styles = TONES[tone];
  return (
    <form action={setLocale} className={className}>
      <fieldset
        className={`flex h-10 shrink-0 gap-0.5 rounded-md border-[1.5px] p-0.5 ${styles.group}`}
      >
        <legend className="sr-only">{t("language")}</legend>
        {LOCALES.map((code) => (
          <button
            key={code}
            type="submit"
            name="locale"
            value={code}
            lang={code}
            aria-label={t(`languageNames.${code}`)}
            aria-pressed={code === locale}
            className={`min-w-11 rounded-[7px] px-2 text-sm font-semibold uppercase ${code === locale ? styles.selected : styles.idle}`}
          >
            {code}
          </button>
        ))}
      </fieldset>
    </form>
  );
}
