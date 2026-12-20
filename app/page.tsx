import { Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/styles";
import { listPlaces } from "@/lib/queries/places";
import { NO_FILTERS } from "@/lib/validations/place-filters";

/**
 * The home layout: a bottom sheet on phones and a left panel on desktop, beside the map area.
 * The map, pins and list rows fill these regions in the next part.
 */
export default async function Home() {
  const [places, t, tNav] = await Promise.all([
    listPlaces(NO_FILTERS),
    getTranslations("home"),
    getTranslations("nav"),
  ]);
  const count = places.length;

  return (
    <main
      id="main"
      data-fills-viewport
      className="relative flex min-h-0 flex-1"
    >
      <section
        aria-labelledby="results-heading"
        className="fixed inset-x-0 bottom-0 z-[1100] flex flex-col rounded-t-lg bg-surface pb-[env(safe-area-inset-bottom)] shadow-sheet lg:static lg:z-auto lg:w-[360px] lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-r lg:border-line lg:pb-0 lg:shadow-none xl:w-[400px]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2 mb-2 h-1 w-9 rounded-full bg-line-strong/60 lg:hidden"
        />
        <div className="flex min-h-17 items-center gap-3 px-4 pb-3 lg:px-5 lg:pt-5">
          <div className="min-w-0 flex-1">
            <h1
              id="results-heading"
              className="text-md font-semibold tracking-[-0.005em] tabular lg:text-lg"
            >
              {count > 0 ? t("placesInView", { count }) : t("emptyTitle")}
            </h1>
            <p className="text-sm text-muted">
              {count > 0 ? (
                <>
                  <span className="lg:hidden">{t("sortShort")}</span>
                  <span className="max-lg:hidden">{t("sort")}</span>
                </>
              ) : (
                t("emptyBody")
              )}
            </p>
          </div>
          <Link
            href="/submit"
            className={`${buttonStyles.secondary} h-9 px-3 lg:hidden`}
          >
            <Plus aria-hidden="true" />
            {t("add")}
          </Link>
        </div>
        {count > 0 ? (
          <Link
            href="/submit"
            className="border-t border-line px-5 py-3.5 text-base text-brand-text underline max-lg:hidden"
          >
            {t("missingPlace")}
          </Link>
        ) : (
          <div className="px-5 pb-5 max-lg:hidden">
            <Link href="/submit" className={buttonStyles.primary}>
              <Plus aria-hidden="true" />
              {tNav("addPlace")}
            </Link>
          </div>
        )}
      </section>
      <div className="flex-1 bg-bg" />
    </main>
  );
}
