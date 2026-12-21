"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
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

/** EN | ID segmented control: each choice links to the same page under the other language's address. */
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
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const href = search ? `${pathname}?${search}` : pathname;
  return (
    <div className={className}>
      <fieldset
        className={`flex h-10 shrink-0 gap-0.5 rounded-md border-[1.5px] p-0.5 ${styles.group}`}
      >
        <legend className="sr-only">{t("language")}</legend>
        {LOCALES.map((code) => (
          <Link
            key={code}
            href={href}
            locale={code}
            lang={code}
            hrefLang={code}
            aria-label={t(`languageNames.${code}`)}
            aria-current={code === locale ? "true" : undefined}
            className={`flex min-w-11 items-center justify-center rounded-[7px] px-2 text-sm font-semibold uppercase ${code === locale ? styles.selected : styles.idle}`}
          >
            {code}
          </Link>
        ))}
      </fieldset>
    </div>
  );
}
