import type { PriceRow } from "@/lib/price-board";

/** The price list: dish on the left, the price as the person wrote it on the right. */
export function PriceBoardRows({ rows }: { rows: PriceRow[] }) {
  return (
    <ul>
      {rows.map((row, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: price lines can repeat, and the list never reorders.
          key={index}
          className="flex items-baseline gap-3 border-b border-dashed border-line py-[3px] text-md"
        >
          <span className="min-w-0 flex-1">{row.item}</span>
          {row.price && (
            <span className="font-semibold whitespace-nowrap tabular">
              {row.price}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
