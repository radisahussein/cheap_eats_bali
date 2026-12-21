import { describe, expect, it } from "vitest";
import { freeSlug, placeSlugBase, slugify } from "@/lib/slug";

// Growth plan: a place page's readable address, such as /id/places/warung-name-canggu.
describe("slugify", () => {
  it("lowercases, drops accents and joins words with single hyphens", () => {
    expect(slugify("  Warung  Nasi Ayam Bu Komang! ")).toBe(
      "warung-nasi-ayam-bu-komang",
    );
    expect(slugify("Café Déjà-vu & Co.")).toBe("cafe-deja-vu-co");
  });
});

describe("placeSlugBase", () => {
  it("is the name and the area", () => {
    expect(placeSlugBase("Warung Ayu", "Nusa Dua")).toBe("warung-ayu-nusa-dua");
  });
});

describe("freeSlug", () => {
  it("keeps a free slug and numbers a taken one from 2, skipping numbers that are taken too", () => {
    expect(freeSlug("warung-ayu-canggu", new Set())).toBe("warung-ayu-canggu");
    expect(freeSlug("warung-ayu-canggu", new Set(["warung-ayu-canggu"]))).toBe(
      "warung-ayu-canggu-2",
    );
    expect(
      freeSlug(
        "warung-ayu-canggu",
        new Set(["warung-ayu-canggu", "warung-ayu-canggu-2"]),
      ),
    ).toBe("warung-ayu-canggu-3");
  });
});
