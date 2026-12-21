import { describe, expect, it, vi } from "vitest";

let sent = new Headers();
vi.mock("next/headers", () => ({ headers: async () => sent }));
const { visitorRegion } = await import("@/lib/region");

// Growth plan: a coarse region from the host's headers, nothing finer.
describe("visitorRegion", () => {
  it("calls a visit from Bali's province Bali", async () => {
    sent = new Headers({
      "x-vercel-ip-country": "ID",
      "x-vercel-ip-country-region": "BA",
    });
    expect(await visitorRegion()).toEqual({ region: "bali" });
  });

  it("calls a visit from elsewhere in Indonesia the rest of Indonesia, and one from another country abroad", async () => {
    sent = new Headers({
      "x-vercel-ip-country": "ID",
      "x-vercel-ip-country-region": "JK",
    });
    expect(await visitorRegion()).toEqual({ region: "indonesia" });
    sent = new Headers({ "x-vercel-ip-country": "au" });
    expect(await visitorRegion()).toEqual({ region: "abroad" });
  });

  it("returns nothing without the headers, and drops values that are not short codes", async () => {
    sent = new Headers();
    expect(await visitorRegion()).toEqual({});
    sent = new Headers({ "x-vercel-ip-country": "<script>alert(1)</script>" });
    expect(await visitorRegion()).toEqual({});
  });
});
