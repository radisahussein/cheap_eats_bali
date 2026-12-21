import { describe, expect, it, vi } from "vitest";
import { generateMetadata } from "@/app/[locale]/areas/[area]/page";

// Words do not matter here; only the robots rule does.
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
  getLocale: async () => "en",
}));

const metadataFor = (area: string) =>
  generateMetadata({ params: Promise.resolve({ locale: "en", area }) });

// Growth plan: an area with fewer than 3 places is noindex. Next copies a robots key set to undefined over the
// layout's own rule (a sample-data copy must stay unindexed), so a well-filled area must leave the key out entirely.
describe("area page metadata", () => {
  it("asks search engines not to index an area with fewer than 3 places", async () => {
    expect((await metadataFor("kuta")).robots).toEqual({ index: false });
  });

  it("leaves the robots key out for an area with 3 or more places, so the layout's rule stands", async () => {
    expect(Object.hasOwn(await metadataFor("seminyak"), "robots")).toBe(false);
  });
});
