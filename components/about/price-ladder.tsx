import { getTranslations } from "next-intl/server";
import { PRICE_RANGES } from "@/lib/constants";

// Bar lengths read the price ladder's steps, not place counts: the page lists no data of its own.
const LADDER_WIDTH = ["w-1/4", "w-2/4", "w-3/4", "w-full"] as const;

/** The four price ranges as a ladder of bars, shared by the About page and the home page. */
export async function PriceLadder() {
  const places = await getTranslations("place");
  return (
    <ol className="space-y-3 rounded-lg border border-raised-border bg-surface-raised p-5 shadow-1">
      {PRICE_RANGES.map((range, index) => (
        <li key={range} className="flex items-center gap-4">
          <span className="w-28 shrink-0 rounded-full border-[1.5px] border-brand px-3 py-1 text-center font-semibold text-brand-text text-sm">
            {places(`priceShort.${range}`)}
          </span>
          <span
            aria-hidden="true"
            className={`h-3 rounded-full bg-brand ${LADDER_WIDTH[index]}`}
          />
          <span className="sr-only">{places(`priceFull.${range}`)}</span>
        </li>
      ))}
    </ol>
  );
}
