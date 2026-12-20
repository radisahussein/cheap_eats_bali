import { describe, expect, it } from "vitest";
import { groupTags } from "@/lib/place-tags";

describe("groupTags", () => {
  it("puts each tag in its group, most-used first, and leaves out empty groups", () => {
    expect(
      groupTags([
        { tag: "quiet", count: 2 },
        { tag: "cash_only", count: 8 },
        { tag: "parking", count: 1 },
        { tag: "busy", count: 5 },
        { tag: "takeaway", count: 3 },
      ]),
    ).toEqual([
      { group: "amenities", tags: [{ tag: "parking", count: 1 }] },
      {
        group: "vibe",
        tags: [
          { tag: "busy", count: 5 },
          { tag: "quiet", count: 2 },
        ],
      },
      {
        group: "practical",
        tags: [
          { tag: "cash_only", count: 8 },
          { tag: "takeaway", count: 3 },
        ],
      },
    ]);
    expect(groupTags([])).toEqual([]);
  });

  it("keeps the spec's order for tags with the same count", () => {
    const tied = groupTags([
      { tag: "loud", count: 2 },
      { tag: "quiet", count: 2 },
    ]);
    expect(tied[0].tags.map((t) => t.tag)).toEqual(["quiet", "loud"]);
  });
});
