import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics";
import { PlaceFiltersProvider } from "@/components/map/filters-context";
import { Band } from "@/components/shell/band";
import { MotionRoot } from "@/components/ui/motion-root";
import { authMode, env } from "@/lib/env";
import "./globals.css";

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

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("title"), description: t("description") };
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
}: {
  children: ReactNode;
}) {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("shell"),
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
        <NextIntlClientProvider>
          <MotionRoot>
            <PlaceFiltersProvider>
              <Band />
              {children}
            </PlaceFiltersProvider>
          </MotionRoot>
        </NextIntlClientProvider>
        <Analytics
          apiKey={env.NEXT_PUBLIC_POSTHOG_KEY}
          apiHost={env.NEXT_PUBLIC_POSTHOG_HOST}
        />
      </body>
    </html>
  );
  // Without Clerk keys the provider is left out, so Clerk never starts its keyless mode.
  return authMode === "clerk" ? <ClerkProvider>{page}</ClerkProvider> : page;
}
