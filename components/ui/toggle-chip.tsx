import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** A pill that turns on and off; selected chips also show a check, so colour is never the only cue. */
export function ToggleChip({
  pressed,
  onToggle,
  children,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className="pressable flex h-10 items-center gap-1.5 rounded-full border-[1.5px] border-line-strong px-4 text-base font-medium text-text not-aria-pressed:hover:bg-bg aria-pressed:border-brand aria-pressed:hover:bg-brand-hover aria-pressed:bg-brand aria-pressed:pl-3 aria-pressed:text-on-brand"
    >
      {pressed && <Check aria-hidden="true" className="size-4" />}
      {children}
    </button>
  );
}
