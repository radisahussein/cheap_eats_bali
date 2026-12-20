import { PLACE_TAG_GROUPS, type PlaceTag } from "./constants";

export interface TagCount {
  tag: PlaceTag;
  count: number;
}

/** Tags split into the spec's three groups, each most-used first (ties keep the spec's order); empty groups are left out. */
export function groupTags(counts: TagCount[]) {
  return (
    Object.entries(PLACE_TAG_GROUPS) as [
      keyof typeof PLACE_TAG_GROUPS,
      readonly PlaceTag[],
    ][]
  ).flatMap(([group, order]) => {
    const tags = counts
      .filter(({ tag }) => order.includes(tag))
      .toSorted(
        (a, b) =>
          b.count - a.count || order.indexOf(a.tag) - order.indexOf(b.tag),
      );
    return tags.length > 0 ? [{ group, tags }] : [];
  });
}
