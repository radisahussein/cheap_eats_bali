import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import en from "@/i18n/messages/en.json";
import id from "@/i18n/messages/id.json";

const MESSAGES = { en, id };

/** Renders UI the way the app does: inside next-intl with the real message files, which a rerender keeps. */
export function renderWithIntl(ui: ReactNode, locale: "en" | "id" = "en") {
  return render(ui, {
    wrapper: ({ children }) => (
      <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
        {children}
      </NextIntlClientProvider>
    ),
  });
}
