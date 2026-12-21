import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/constants";
import { pageAlternates } from "@/lib/seo";

const SECTIONS = [
  "visits",
  "account",
  "reactions",
  "others",
  "choices",
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return {
    title: t("title"),
    description: t("metaDescription"),
    alternates: pageAlternates(locale, "/privacy"),
  };
}

export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 pb-16 lg:px-8"
    >
      <h1 className="text-xl font-semibold tracking-[-0.005em]">
        {t("title")}
      </h1>
      <p className="mt-3 max-w-[65ch] text-base text-muted">{t("intro")}</p>
      {SECTIONS.map((section) => (
        <section key={section} className="mt-8">
          <h2 className="text-lg font-semibold">
            {t(`sections.${section}.title`)}
          </h2>
          <p className="mt-2 max-w-[65ch] text-base">
            {t(`sections.${section}.body`)}
          </p>
        </section>
      ))}
    </main>
  );
}
