export interface PriceRow {
  item: string;
  price?: string;
}

// An optional Rp, digits with optional thousands separators, and an optional rb, ribu or k,
// after a space (or a colon, dash or equals sign) that separates it from the item.
const PRICE_AT_END =
  /^(.*?\S)[\s:=–-]*\s((?:Rp\.?\s?)?\d+(?:[.,]\d{3})*(?:\s?(?:rb|ribu|k))?)$/i;

/** Splits "Nasi campur 15rb" into item and price; the price stays exactly as written. */
export function splitPriceLine(line: string): PriceRow {
  const match = PRICE_AT_END.exec(line.trim());
  if (!match) return { item: line.trim() };
  return { item: match[1].replace(/[\s:=–-]+$/, ""), price: match[2] };
}

/** The place's price list, one row per line. */
export function priceBoard(notes: string | null): PriceRow[] {
  return (notes ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map(splitPriceLine);
}
