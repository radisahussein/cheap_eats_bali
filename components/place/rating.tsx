"use client";

import { Star } from "lucide-react";
import { usePlaceText } from "./use-place-text";

/** The average rating with its review count; a place without reviews says so instead. */
export function Rating({
  rating,
  reviewCount,
}: {
  rating: number | null;
  reviewCount: number;
}) {
  const text = usePlaceText();
  if (rating === null || reviewCount === 0) {
    return <span className="text-sm text-muted">{text.noReviews()}</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm whitespace-nowrap tabular">
      <Star aria-hidden="true" className="size-4 fill-star text-star" />
      <span className="font-semibold text-text">{text.rating(rating)}</span>
      <span className="text-muted">· {text.reviews(reviewCount)}</span>
    </span>
  );
}
