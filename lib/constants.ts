export const PRICE_RANGES = ["<20k", "20-50k", "50-100k", ">100k"] as const;
export type PriceRange = (typeof PRICE_RANGES)[number];

export const CATEGORIES = [
  "warung",
  "restaurant",
  "cafe",
  "food_court",
  "street_food",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const PLACE_STATUSES = ["active", "flagged", "removed"] as const;
export type PlaceStatus = (typeof PLACE_STATUSES)[number];

export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const EMOJI_REACTIONS = ["🔥", "💯", "👍", "👎", "😐", "🍽️"] as const;
export type EmojiReaction = (typeof EMOJI_REACTIONS)[number];

export const PLACE_TAGS = [
  "fast_wifi",
  "slow_wifi",
  "has_chargers",
  "no_chargers",
  "air_conditioned",
  "outdoor_seating",
  "indoor_smoking",
  "parking",
  "quiet",
  "loud",
  "busy",
  "family_friendly",
  "solo_friendly",
  "wfh_friendly",
  "romantic",
  "local_crowd",
  "tourist_crowd",
  "cash_only",
  "card_accepted",
  "open_late",
  "open_early",
  "takeaway",
  "delivery",
  "fast_service",
  "slow_service",
] as const;
export type PlaceTag = (typeof PLACE_TAGS)[number];

export const FLAG_TARGETS = ["place", "review"] as const;
export type FlagTarget = (typeof FLAG_TARGETS)[number];

export const AUTO_FLAG_THRESHOLD = 3;

export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie names; NEXT_LOCALE is the name next-intl uses. */
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const DEMO_USER_COOKIE = "ceb_demo_user";

/** Ranking assumes this many imaginary reviews at the prior mean, so a place with one 5-star review does not outrank forty 4.8s. */
export const RANKING_PRIOR_MEAN = 3.5;
export const RANKING_PRIOR_WEIGHT = 3;

/** The island of Bali, used by every coordinate check and the map. */
export const BALI_BOUNDS = {
  south: -8.85,
  north: -8.05,
  west: 114.42,
  east: 115.72,
} as const;
