import { describe, expect, it } from "vitest";
import { pinMove } from "@/lib/map/pin-move";

// Design direction: the map pans only if the selected pin would be hidden under the sheet.
// The numbers are a 390 x 844 phone with the place sheet up: chips take the top 68 px and
// the sheet starts at 505 px, 24 px of breathing room inside each edge.
const FREE = { top: 68, left: 24, right: 366, bottom: 505 - 24 };
const NO_ROOM = { top: 0, right: 0, bottom: 0, left: 0 };

describe("pinMove", () => {
  it("leaves the map alone when the pin already shows above the sheet", () => {
    expect(pinMove({ x: 190, y: 300 }, FREE, NO_ROOM)).toBe("none");
  });

  it("pans when the pin is under the sheet and the map can scroll that far", () => {
    expect(pinMove({ x: 190, y: 640 }, FREE, { ...NO_ROOM, bottom: 400 })).toBe(
      "pan",
    );
  });

  // Seen at the island-wide zoom: the bounds stopped the pan and the pin stayed under the sheet.
  it("zooms when the map's bounds would stop the pan short", () => {
    expect(pinMove({ x: 190, y: 493 }, FREE, { ...NO_ROOM, bottom: 6 })).toBe(
      "zoom",
    );
  });

  it("checks the edge the pin is past, not the others", () => {
    expect(pinMove({ x: 10, y: 300 }, FREE, { ...NO_ROOM, left: 30 })).toBe(
      "pan",
    );
    expect(pinMove({ x: 10, y: 300 }, FREE, { ...NO_ROOM, right: 900 })).toBe(
      "zoom",
    );
  });
});
