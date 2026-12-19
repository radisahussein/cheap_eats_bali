// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitch } from "@/components/shell/language-switch";
import { renderWithIntl } from "./render";

vi.mock("@/lib/actions/locale", () => ({ setLocale: vi.fn() }));

afterEach(cleanup);

describe("LanguageSwitch", () => {
  it("marks the current language as pressed, labelled in its own language", () => {
    renderWithIntl(<LanguageSwitch tone="surface" />, "id");
    const english = screen.getByRole("button", { name: "English" });
    const indonesian = screen.getByRole("button", { name: "Bahasa Indonesia" });

    expect(indonesian.getAttribute("aria-pressed")).toBe("true");
    expect(english.getAttribute("aria-pressed")).toBe("false");
    expect(english.lang).toBe("en");
    expect(indonesian.lang).toBe("id");
    expect(screen.getByRole("group", { name: "Bahasa" })).toBeDefined();
  });

  it("submits the chosen language", () => {
    renderWithIntl(<LanguageSwitch tone="band" />, "en");
    const indonesian = screen.getByRole("button", { name: "Bahasa Indonesia" });
    expect(indonesian.getAttribute("type")).toBe("submit");
    expect(indonesian.getAttribute("name")).toBe("locale");
    expect(indonesian.getAttribute("value")).toBe("id");
  });
});
