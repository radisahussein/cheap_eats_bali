// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitch } from "@/components/shell/language-switch";
import { renderWithIntl } from "./render";

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/places/abc",
  Link: ({ href, locale, ...rest }: { href: string; locale: string }) => (
    <a href={`/${locale}${href}`} {...rest} />
  ),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("price=lt20k"),
}));

afterEach(cleanup);

describe("LanguageSwitch", () => {
  it("marks the current language as pressed, labelled in its own language", () => {
    renderWithIntl(<LanguageSwitch tone="surface" />, "id");
    const english = screen.getByRole("link", { name: "English" });
    const indonesian = screen.getByRole("link", { name: "Bahasa Indonesia" });

    expect(indonesian.getAttribute("aria-current")).toBe("true");
    expect(english.getAttribute("aria-current")).toBeNull();
    expect(english.lang).toBe("en");
    expect(indonesian.lang).toBe("id");
    expect(screen.getByRole("group", { name: "Bahasa" })).toBeDefined();
  });

  it("links each language to the same page and filters under its own address", () => {
    renderWithIntl(<LanguageSwitch tone="band" />, "en");
    expect(
      screen
        .getByRole("link", { name: "Bahasa Indonesia" })
        .getAttribute("href"),
    ).toBe("/id/places/abc?price=lt20k");
    expect(
      screen.getByRole("link", { name: "English" }).getAttribute("href"),
    ).toBe("/en/places/abc?price=lt20k");
  });
});
