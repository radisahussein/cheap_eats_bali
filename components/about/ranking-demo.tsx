"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { RANKING_PRIOR_MEAN } from "@/lib/constants";
import { computeScore } from "@/lib/ranking";

// Two made-up warungs: the formula is the app's own (lib/ranking.ts), the people are not.
const ESTABLISHED = { reviews: 50, average: 4.4 } as const;
const MAX_NEW_REVIEWS = 20;
const SCORE_FLOOR = 3.5;
const SCORE_CEIL = 5;
const CHART = {
  width: 360,
  height: 220,
  left: 36,
  right: 12,
  top: 12,
  bottom: 32,
};

const established = computeScore(
  ESTABLISHED.reviews * ESTABLISHED.average,
  ESTABLISHED.reviews,
);
/** A new warung whose every review is five stars. */
const newScore = (reviews: number) => computeScore(5 * reviews, reviews);

const x = (reviews: number) =>
  CHART.left +
  ((reviews - 1) / (MAX_NEW_REVIEWS - 1)) *
    (CHART.width - CHART.left - CHART.right);
const y = (score: number) =>
  CHART.top +
  ((SCORE_CEIL - score) / (SCORE_CEIL - SCORE_FLOOR)) *
    (CHART.height - CHART.top - CHART.bottom);

const curve = Array.from({ length: MAX_NEW_REVIEWS }, (_, i) => i + 1)
  .map((n) => `${x(n).toFixed(1)},${y(newScore(n)).toFixed(1)}`)
  .join(" ");

/** The slider that shows why one five-star review does not outrank fifty good ones. */
export function RankingDemo() {
  const t = useTranslations("about.ranking");
  const sliderId = useId();
  const [reviews, setReviews] = useState(1);
  const score = newScore(reviews);
  const ahead = score > established;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="rounded-lg border border-raised-border bg-surface-raised p-5 shadow-1">
        <dl className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <dt className="font-semibold">{t("established")}</dt>
            <dd className="font-display text-xl">{established.toFixed(2)}</dd>
            <dd className="w-full text-muted text-sm">
              {t("establishedDetail", {
                count: ESTABLISHED.reviews,
                average: ESTABLISHED.average,
              })}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-line border-t pt-3">
            <dt className="font-semibold">{t("fresh")}</dt>
            <dd className="font-display text-brand-text text-xl">
              {score.toFixed(2)}
            </dd>
          </div>
        </dl>
        <label htmlFor={sliderId} className="mt-4 block font-medium text-sm">
          {t("slider", { count: reviews })}
        </label>
        <input
          id={sliderId}
          type="range"
          min={1}
          max={MAX_NEW_REVIEWS}
          value={reviews}
          onChange={(event) => setReviews(Number(event.target.value))}
          className="mt-2 w-full accent-brand"
        />
        <p aria-live="polite" className="mt-3 font-medium text-sm">
          {ahead ? t("ahead") : t("behind")}
        </p>
      </div>
      <figure className="rounded-lg border border-raised-border bg-surface-raised p-4 shadow-1">
        <svg
          viewBox={`0 0 ${CHART.width} ${CHART.height}`}
          role="img"
          aria-label={t("chartLabel")}
          className="w-full"
        >
          {[3.5, 4, 4.5, 5].map((tick) => (
            <g key={tick}>
              <line
                x1={CHART.left}
                x2={CHART.width - CHART.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="var(--line)"
              />
              <text
                x={CHART.left - 6}
                y={y(tick) + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {tick.toFixed(1)}
              </text>
            </g>
          ))}
          <line
            x1={CHART.left}
            x2={CHART.width - CHART.right}
            y1={y(established)}
            y2={y(established)}
            stroke="var(--text)"
            strokeDasharray="5 4"
          />
          <text
            x={CHART.width - CHART.right}
            y={y(established) - 6}
            textAnchor="end"
            fontSize="11"
            fill="var(--text)"
          >
            {t("establishedShort", { score: established.toFixed(2) })}
          </text>
          <polyline
            points={curve}
            fill="none"
            stroke="var(--brand)"
            strokeWidth="2.5"
          />
          <circle
            cx={x(reviews)}
            cy={y(score)}
            r="5.5"
            fill="var(--brand)"
            stroke="var(--surface)"
            strokeWidth="2"
          />
          {[1, 5, 10, 15, 20].map((tick) => (
            <text
              key={tick}
              x={x(tick)}
              y={CHART.height - 14}
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-muted)"
            >
              {tick}
            </text>
          ))}
          <text
            x={CHART.width - CHART.right}
            y={CHART.height - 1}
            textAnchor="end"
            fontSize="11"
            fill="var(--text-muted)"
          >
            {t("axis")}
          </text>
        </svg>
        <figcaption className="mt-1 text-muted text-xs">
          {t("caption", { mean: RANKING_PRIOR_MEAN })}
        </figcaption>
      </figure>
    </div>
  );
}
