"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useMemo } from "react";
import type {
  Category,
  Cuisine,
  PLACE_TAG_GROUPS,
  PlaceTag,
  PriceRange,
} from "@/lib/constants";

/** The shared wording for a place's category, price tier, tags and rating, in the active language. */
export function usePlaceText() {
  const t = useTranslations("place");
  const format = useFormatter();
  return useMemo(
    () => ({
      category: (category: Category) => t(`category.${category}`),
      priceShort: (range: PriceRange) => t(`priceShort.${range}`),
      priceFull: (range: PriceRange) => t(`priceFull.${range}`),
      cuisine: (cuisine: Cuisine) => t(`cuisine.${cuisine}`),
      tag: (tag: PlaceTag) => t(`tag.${tag}`),
      tagGroup: (group: keyof typeof PLACE_TAG_GROUPS) =>
        t(`tagGroup.${group}`),
      rating: (rating: number) =>
        format.number(rating, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      reviews: (count: number) => t("reviewCount", { count }),
      noReviews: () => t("noReviews"),
    }),
    [t, format],
  );
}
