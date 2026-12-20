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

/** The spec's three tag groups, in the order the filter panel shows them. */
export const PLACE_TAG_GROUPS = {
  amenities: [
    "fast_wifi",
    "slow_wifi",
    "has_chargers",
    "no_chargers",
    "air_conditioned",
    "outdoor_seating",
    "indoor_smoking",
    "parking",
  ],
  vibe: [
    "quiet",
    "loud",
    "busy",
    "family_friendly",
    "solo_friendly",
    "wfh_friendly",
    "romantic",
    "local_crowd",
    "tourist_crowd",
  ],
  practical: [
    "cash_only",
    "card_accepted",
    "open_late",
    "open_early",
    "takeaway",
    "delivery",
    "fast_service",
    "slow_service",
  ],
} as const satisfies Record<string, readonly PlaceTag[]>;

/** The predefined cuisine list the spec asks for; the sample data uses exactly these. */
export const CUISINES = [
  "bali",
  "jawa",
  "padang",
  "sunda",
  "chinese",
  "seafood",
  "bakso_mie",
  "ayam",
  "babi",
  "sate",
  "vegetarian",
  "jajanan",
] as const;
export type Cuisine = (typeof CUISINES)[number];

/** Where a place can be located: the submit form's area list and the map's area names. */
export const AREAS = [
  "Amed",
  "Bangli",
  "Candidasa",
  "Canggu",
  "Denpasar",
  "Gianyar",
  "Jimbaran",
  "Kerobokan",
  "Kintamani",
  "Klungkung",
  "Kuta",
  "Legian",
  "Lovina",
  "Negara",
  "Nusa Dua",
  "Pecatu",
  "Sanur",
  "Seminyak",
  "Singaraja",
  "Tabanan",
  "Ubud",
  "Uluwatu",
] as const;
export type Area = (typeof AREAS)[number];

/** The minimum average ratings the map filter offers. */
export const MIN_RATINGS = [3, 4, 4.5] as const;
export type MinRating = (typeof MIN_RATINGS)[number];

export const FLAG_TARGETS = ["place", "review"] as const;
export type FlagTarget = (typeof FLAG_TARGETS)[number];

export const AUTO_FLAG_THRESHOLD = 3;

/** The reasons the report form offers; the English wording is what an admin reads in the flag. */
export const REPORT_REASONS = {
  closed: "Closed for good",
  notCheap: "Not cheap anymore",
  wrongLocation: "Wrong location",
  spam: "Spam or offensive",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie names; NEXT_LOCALE is the name next-intl uses. */
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const DEMO_USER_COOKIE = "ceb_demo_user";
/** Set once the first-visit opening on the map has been dismissed. */
export const INTRO_COOKIE = "ceb_intro";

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

/** The tile server's deepest zoom level. The shallowest is whatever fits the whole island on screen. */
export const MAP_MAX_ZOOM = 19;

/** Opens the phone's maps app (or Google Maps on a computer) at a coordinate. */
export const DIRECTIONS_URL = "https://www.google.com/maps/search/?api=1";

export const MAX_PLACE_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_FORMATS = ["jpg", "png", "webp"] as const;
/** Where signed uploads for places land in Cloudinary. */
export const CLOUDINARY_FOLDER = "cheap-eats/places";
