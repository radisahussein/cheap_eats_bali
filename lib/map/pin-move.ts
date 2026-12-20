/** Distances in screen pixels from each edge of the map. */
export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * How the map brings a selected pin into the part of the screen the chips and sheet leave free:
 * no move when it already shows there, a pan when the map's bounds leave room for one, otherwise
 * a zoom, because near the island-wide view the bounds stop a pan before the pin clears the sheet.
 * `free` is the visible box in screen pixels; `room` is how far the map may pan past each edge.
 */
export function pinMove(
  pin: { x: number; y: number },
  free: Edges,
  room: Edges,
): "none" | "pan" | "zoom" {
  const shift: Edges = {
    top: free.top - pin.y,
    right: pin.x - free.right,
    bottom: pin.y - free.bottom,
    left: free.left - pin.x,
  };
  const past = (Object.keys(shift) as (keyof Edges)[]).filter(
    (edge) => shift[edge] > 0,
  );
  if (past.length === 0) return "none";
  return past.every((edge) => shift[edge] <= room[edge]) ? "pan" : "zoom";
}
