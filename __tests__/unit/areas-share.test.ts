import { describe, expect, it } from "vitest";
import { areaFromSlug, areaSlug } from "@/lib/areas";
import { AREAS } from "@/lib/constants";
import { placeUrl, whatsappUrl } from "@/lib/share";

describe("area slugs", () => {
  it("turn a name with a space into a hyphenated address and back", () => {
    expect(areaSlug("Nusa Dua")).toBe("nusa-dua");
    expect(areaFromSlug("nusa-dua")).toBe("Nusa Dua");
  });

  it("give every area its own address", () => {
    expect(new Set(AREAS.map(areaSlug)).size).toBe(AREAS.length);
  });

  it("do not accept names that are not areas", () => {
    expect(areaFromSlug("atlantis")).toBeUndefined();
    expect(areaFromSlug("Ubud")).toBeUndefined();
  });
});

describe("share links", () => {
  it("address a place page in the sharer's language and tag the visit as coming from a share", () => {
    expect(placeUrl("https://x.vercel.app", "id", "warung-ayu-canggu")).toBe(
      "https://x.vercel.app/id/places/warung-ayu-canggu?utm_source=share",
    );
  });

  it("fill WhatsApp's share screen with the encoded message", () => {
    expect(whatsappUrl("Warung Ayu & Co: https://x/id/places/1")).toBe(
      "https://wa.me/?text=Warung%20Ayu%20%26%20Co%3A%20https%3A%2F%2Fx%2Fid%2Fplaces%2F1",
    );
  });
});
