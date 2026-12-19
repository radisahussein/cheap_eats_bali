import { describe, expect, it } from "vitest";
import { pickLocale } from "@/i18n/locale";

describe("pickLocale", () => {
  it("uses the saved language choice first", () => {
    expect(pickLocale("id", "en-US,en;q=0.9")).toBe("id");
    expect(pickLocale("en", "id-ID,id;q=0.9")).toBe("en");
  });

  it("falls back to the browser language when nothing valid is saved", () => {
    expect(pickLocale(undefined, "id-ID,id;q=0.9,en;q=0.8")).toBe("id");
    expect(pickLocale("fr", "id")).toBe("id");
  });

  it("honours the browser's order of preference", () => {
    expect(pickLocale(undefined, "fr-FR,en;q=0.5,id;q=0.8")).toBe("id");
    expect(pickLocale(undefined, "en;q=0.9,ID;q=1")).toBe("id");
  });

  it("uses English when neither the cookie nor the browser names a supported language", () => {
    expect(pickLocale(undefined, null)).toBe("en");
    expect(pickLocale(undefined, "fr-FR,de;q=0.9")).toBe("en");
    expect(pickLocale(undefined, "id;q=0")).toBe("en");
  });
});
