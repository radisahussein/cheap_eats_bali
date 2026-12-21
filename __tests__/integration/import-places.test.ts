import { count } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { places } from "@/lib/db/schema";
import { importPlaces } from "@/lib/import-places";

const warung = {
  name: "Warung Makan Bu Mangku",
  description:
    "Nasi campur with lawar and sate lilit, cooked fresh each morning.",
  lat: -8.5069,
  lng: 115.2625,
  area: "Ubud",
  category: "warung",
  priceRange: "<20k",
  cuisineTags: ["bali"],
};
const count0 = async () => (await db.select({ n: count() }).from(places))[0].n;

describe("importPlaces", () => {
  it("adds a real place with a readable address and skips it the second time", async () => {
    const before = await count0();
    expect(await importPlaces(db, [warung])).toEqual({
      ok: true,
      added: 1,
      skipped: 0,
    });
    expect(await count0()).toBe(before + 1);
    expect(await importPlaces(db, [warung])).toEqual({
      ok: true,
      added: 0,
      skipped: 1,
    });
    const slugs = (await db.select({ s: places.slug }).from(places)).map(
      (r) => r.s,
    );
    expect(slugs).toContain("warung-makan-bu-mangku-ubud");
  });

  it("writes nothing when any place is bad, and names each bad one", async () => {
    const before = await count0();
    const result = await importPlaces(db, [
      { ...warung, name: "Warung Baru Ubud" },
      { ...warung, name: "Far Away", lat: 40.7, lng: -74 },
      { ...warung, name: "No area", area: "Atlantis" },
      { ...warung, name: "Short", description: "x" },
    ]);
    expect(result).toEqual({
      ok: false,
      problems: [
        "Place 2: check lat, lng.",
        "Place 3: check area.",
        "Place 4: check description.",
      ],
    });
    expect(await count0()).toBe(before);
  });

  it("names a misspelled field and a row that is not an object", async () => {
    const result = await importPlaces(db, [
      { ...warung, name: "Typo Warung", priceNote: "Rp 15.000" },
      "Warung Baru",
    ]);
    expect(result).toEqual({
      ok: false,
      problems: [
        "Place 1: check priceNote (not a known field).",
        "Place 2: check the row (it must be an object).",
      ],
    });
  });

  it("skips a place already there under different capitals", async () => {
    await importPlaces(db, [{ ...warung, name: "Warung Kopi Ubud Tua" }]);
    const before = await count0();
    expect(
      await importPlaces(db, [{ ...warung, name: "WARUNG KOPI UBUD TUA" }]),
    ).toEqual({ ok: true, added: 0, skipped: 1 });
    expect(await count0()).toBe(before);
  });

  it("refuses the same name twice in one file and an empty file", async () => {
    const dup = await importPlaces(db, [warung, warung]);
    expect(dup.ok).toBe(false);
    expect((await importPlaces(db, [])).ok).toBe(false);
  });
});
