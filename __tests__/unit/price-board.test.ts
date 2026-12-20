import { describe, expect, it } from "vitest";
import { priceBoard, splitPriceLine } from "@/lib/price-board";

// Design direction: a line ending in a price splits into item and price, shown exactly as written.
describe("splitPriceLine", () => {
  it.each([
    ["Nasi campur ayam 15rb", "Nasi campur ayam", "15rb"],
    ["Es teh 4K", "Es teh", "4K"],
    ["Kopi tubruk 8k", "Kopi tubruk", "8k"],
    ["Babi guling spesial Rp40.000", "Babi guling spesial", "Rp40.000"],
    ["Ikan bakar per ekor Rp 75.000", "Ikan bakar per ekor", "Rp 75.000"],
    ["Nasi putih 8.000", "Nasi putih", "8.000"],
    ["Sate lilit 10 tusuk 15 ribu", "Sate lilit 10 tusuk", "15 ribu"],
    ["Es jeruk: 5rb", "Es jeruk", "5rb"],
    ["Big breakfast 70000", "Big breakfast", "70000"],
  ])("splits %j", (line, item, price) => {
    expect(splitPriceLine(line)).toEqual({ item, price });
  });

  it("keeps a line without a price whole", () => {
    expect(splitPriceLine("Gratis es teh untuk pelajar")).toEqual({
      item: "Gratis es teh untuk pelajar",
    });
  });

  it("keeps a line that is only a price whole, since there is no item to put beside it", () => {
    expect(splitPriceLine("15rb")).toEqual({ item: "15rb" });
  });

  it("keeps a long item intact so it can wrap beside its price", () => {
    const item =
      "Nasi campur lengkap dengan ayam betutu, sate lilit, lawar, telur pindang dan sambal matah";
    expect(splitPriceLine(`${item} 25rb`)).toEqual({ item, price: "25rb" });
  });
});

describe("priceBoard", () => {
  it("makes one row per non-empty line, trimmed", () => {
    expect(priceBoard("  Nasi campur ayam 15rb \n\nEs teh 4rb\n")).toEqual([
      { item: "Nasi campur ayam", price: "15rb" },
      { item: "Es teh", price: "4rb" },
    ]);
  });

  it("is empty without price notes", () => {
    expect(priceBoard(null)).toEqual([]);
    expect(priceBoard(" \n ")).toEqual([]);
  });
});
