import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics";
import { PlaceFiltersProvider } from "@/components/map/filters-context";
import { Band } from "@/components/shell/band";
import { SiteFooter } from "@/components/shell/site-footer";
import { routing } from "@/i18n/routing";
import { authMode, env, loadsSampleData } from "@/lib/env";
import { runningExperiments } from "@/lib/experiments";
import { visitorRegion } from "@/lib/region";
import { openGraphBase } from "@/lib/seo";
import "../globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-barlow",
  display: "swap",
});
const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "metadata" });
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: t("title"),
    description: t("description"),
    openGraph: openGraphBase(locale),
    // A sample-data copy must not end up in a search index.
    robots: loadsSampleData ? { index: false } : undefined,
    verification: env.GOOGLE_SITE_VERIFICATION
      ? { google: env.GOOGLE_SITE_VERIFICATION }
      : undefined,
  };
}

// Android's browser bar takes the colour of the tarp band.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2456C4" },
    { media: "(prefers-color-scheme: dark)", color: "#1A3670" },
  ],
};

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const [t, region, experiments] = await Promise.all([
    getTranslations({ locale, namespace: "shell" }),
    visitorRegion(),
    runningExperiments(),
  ]);
  const page = (
    <html
      lang={locale}
      className={`${barlow.variable} ${barlowCondensed.variable}`}
    >
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main"
          className="sr-only rounded-md bg-surface-raised px-4 py-3 font-semibold text-text shadow-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[1400]"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider locale={locale}>
          <PlaceFiltersProvider>
            <Band />
            {children}
            <SiteFooter locale={locale} />
          </PlaceFiltersProvider>
        </NextIntlClientProvider>
        <Analytics
          apiKey={env.NEXT_PUBLIC_POSTHOG_KEY}
          apiHost={env.NEXT_PUBLIC_POSTHOG_HOST}
          context={{ ...region, ...experiments, language: locale }}
        />
      </body>
    </html>
  );
  return <WithClerk locale={locale}>{page}</WithClerk>;
}

/** Without Clerk keys the provider is left out, so Clerk never starts its keyless mode. */
function WithClerk({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  if (authMode !== "clerk") return children;
  return (
    <ClerkProvider
      signInUrl={`/${locale}/sign-in`}
      signUpUrl={`/${locale}/sign-up`}
    >
      {children}
    </ClerkProvider>
  );
}
