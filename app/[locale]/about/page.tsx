import {
  Banknote,
  Languages,
  MapPinned,
  MessageSquareText,
} from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RankingDemo } from "@/components/about/ranking-demo";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { type Locale, PRICE_RANGES } from "@/lib/constants";
import { pageAlternates } from "@/lib/seo";

const FEATURES = [
  { key: "map", icon: MapPinned },
  { key: "prices", icon: Banknote },
  { key: "reviews", icon: MessageSquareText },
  { key: "languages", icon: Languages },
] as const;

// Bar lengths read the price ladder's steps, not place counts: the page lists no data of its own.
const LADDER_WIDTH = ["w-1/4", "w-2/4", "w-3/4", "w-full"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return {
    title: t("title"),
    description: t("metaDescription"),
    alternates: pageAlternates(locale, "/about"),
  };
}

const sectionHeading =
  "font-display text-3xl uppercase leading-none lg:text-4xl";

/** What the site is and how it ranks, drawn rather than described, with the way to start. */
export default async function AboutPage() {
  const t = await getTranslations("about");
  const places = await getTranslations("place");
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 lg:px-8">
      <section className="pt-10 pb-12 lg:pt-16">
        <h1 className="max-w-[18ch] font-display text-5xl uppercase leading-[0.95] lg:text-7xl">
          {t("headline")}
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg text-muted">{t("intro")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className={buttonStyles.primary}>
            {t("browse")}
          </Link>
          <Link href="/sign-up" className={buttonStyles.secondary}>
            {t("signUp")}
          </Link>
        </div>
      </section>

      <section aria-labelledby="features" className="py-8">
        <h2 id="features" className={sectionHeading}>
          {t("featuresTitle")}
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ key, icon: Icon }) => (
            <li
              key={key}
              className="rounded-lg border border-raised-border bg-surface-raised p-5 shadow-1"
            >
              <Icon aria-hidden="true" className="size-7 text-brand-text" />
              <h3 className="mt-3 font-semibold">
                {t(`features.${key}.title`)}
              </h3>
              <p className="mt-1 text-muted text-sm">
                {t(`features.${key}.body`)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ranking" className="py-8">
        <h2 id="ranking" className={sectionHeading}>
          {t("ranking.title")}
        </h2>
        <p className="mt-3 mb-6 max-w-[65ch] text-muted">
          {t("ranking.intro")}
        </p>
        <RankingDemo />
      </section>

      <section aria-labelledby="prices" className="py-8">
        <h2 id="prices" className={sectionHeading}>
          {t("prices.title")}
        </h2>
        <p className="mt-3 mb-6 max-w-[65ch] text-muted">{t("prices.intro")}</p>
        <ol className="space-y-3 rounded-lg border border-raised-border bg-surface-raised p-5 shadow-1">
          {PRICE_RANGES.map((range, index) => (
            <li key={range} className="flex items-center gap-4">
              <span className="w-28 shrink-0 rounded-full border-[1.5px] border-brand px-3 py-1 text-center font-semibold text-brand-text text-sm">
                {places(`priceShort.${range}`)}
              </span>
              <span
                aria-hidden="true"
                className={`h-3 rounded-full bg-brand ${LADDER_WIDTH[index]}`}
              />
              <span className="sr-only">{places(`priceFull.${range}`)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="start"
        className="mt-8 grid gap-6 rounded-lg bg-band p-6 text-on-band lg:grid-cols-2 lg:p-10"
      >
        <div>
          <h2 id="start" className={sectionHeading}>
            {t("start.title")}
          </h2>
          <p className="mt-3 text-on-band-muted">{t("start.body")}</p>
        </div>
        <div className="flex flex-col justify-center gap-3">
          <Link href="/sign-up" className={buttonStyles.onBand}>
            {t("signUp")}
          </Link>
          <Link href="/" className="text-center font-semibold underline">
            {t("browse")}
          </Link>
          <p className="text-center text-on-band-muted text-sm">
            {t("start.note")}
          </p>
        </div>
      </section>
    </main>
  );
}
