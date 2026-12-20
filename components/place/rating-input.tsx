"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

/** One star of the group: a radio for its count, filled when lit; only the chosen star (or the first) takes Tab. */
function StarButton({
  n,
  value,
  lit,
  ...handlers
}: {
  n: number;
  value: number;
  lit: boolean;
  ref: React.Ref<HTMLButtonElement>;
  onClick: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  onMouseEnter: () => void;
}) {
  const t = useTranslations("community");
  return (
    // biome-ignore lint/a11y/useSemanticElements: star buttons in a radiogroup, as the design asks.
    <button
      {...handlers}
      type="button"
      role="radio"
      aria-checked={value === n}
      aria-label={t("stars", { count: n })}
      tabIndex={value === n || (value === 0 && n === 1) ? 0 : -1}
      className="flex size-10 items-center justify-center rounded-full"
    >
      <Star
        aria-hidden="true"
        className={`size-7 ${lit ? "fill-star text-star" : "text-line-strong"}`}
      />
    </button>
  );
}

interface RatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  describedBy?: string;
}

/** Five star buttons as one radio group: arrow keys move, and the stars fill up to the hovered or chosen one. */
export function RatingInput({
  value,
  onChange,
  describedBy,
}: RatingInputProps) {
  const t = useTranslations("community");
  const [hover, setHover] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const shown = hover || value;

  function move(event: React.KeyboardEvent, from: number) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(5, Math.max(1, from + step));
    onChange(next);
    buttons.current[next - 1]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={t("ratingLegend")}
      aria-describedby={describedBy}
      className="flex"
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <StarButton
          key={n}
          n={n}
          value={value}
          lit={n <= shown}
          ref={(el) => {
            buttons.current[n - 1] = el;
          }}
          onClick={() => onChange(n)}
          onKeyDown={(e) => move(e, n)}
          onMouseEnter={() => setHover(n)}
        />
      ))}
    </div>
  );
}
