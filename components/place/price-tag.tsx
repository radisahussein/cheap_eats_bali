import type { PriceRange } from "@/lib/constants";
import { isCheap } from "@/lib/map/markers";

/** A flat price tag with the same fill-or-outline encoding as the map pins. */
export function PriceTag({
  range,
  label,
}: {
  range: PriceRange;
  label: string;
}) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center rounded-sm px-2 text-[13px] leading-none font-semibold whitespace-nowrap tabular ${
        isCheap(range)
          ? "bg-brand text-on-brand"
          : "bg-pricey text-pricey-text shadow-[inset_0_0_0_1.5px_var(--pin-pricey-border)]"
      }`}
    >
      {label}
    </span>
  );
}
