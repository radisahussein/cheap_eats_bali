import type { PriceRange } from "../constants";

export type PinState = "idle" | "highlighted" | "selected";

/** The two cheaper tiers are filled so they stand out; the pricier ones are outlined. */
export const isCheap = (range: PriceRange) =>
  range === "<20k" || range === "20-50k";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** The inside of a price-tag pin; Leaflet's divIcon wraps it in the focusable marker element. */
export function pinHtml(pin: {
  label: string;
  priceRange: PriceRange;
  state: PinState;
}): string {
  const tier = isCheap(pin.priceRange) ? "cheap" : "pricey";
  return `<span class="pin" data-tier="${tier}" data-state="${pin.state}" aria-hidden="true">${escapeHtml(pin.label)}</span>`;
}

/** Cluster circles grow in three steps: 2–9, 10–49 and 50 or more places. */
export function clusterDiameter(count: number): 36 | 44 | 52 {
  if (count >= 50) return 52;
  if (count >= 10) return 44;
  return 36;
}

export function clusterHtml(count: number, label: string): string {
  const size = clusterDiameter(count);
  return `<span class="cluster" data-size="${size}" style="--size:${size}px" aria-hidden="true">${escapeHtml(label)}</span>`;
}
