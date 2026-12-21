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

/**
 * Roughly the middle of what people call each area, used to suggest one from a pin. These are not administrative
 * centres: Uluwatu sits on the west coast of the Bukit, inside Pecatu village, so Pecatu's point is its inland part.
 */
export const AREA_CENTERS: Record<Area, { lat: number; lng: number }> = {
  Amed: { lat: -8.3399, lng: 115.6556 },
  Bangli: { lat: -8.4544, lng: 115.3549 },
  Candidasa: { lat: -8.5094, lng: 115.5679 },
  Canggu: { lat: -8.6478, lng: 115.1385 },
  Denpasar: { lat: -8.6705, lng: 115.2126 },
  Gianyar: { lat: -8.5441, lng: 115.3254 },
  Jimbaran: { lat: -8.7908, lng: 115.1606 },
  Kerobokan: { lat: -8.66, lng: 115.165 },
  Kintamani: { lat: -8.2496, lng: 115.3437 },
  Klungkung: { lat: -8.5357, lng: 115.4044 },
  Kuta: { lat: -8.7179, lng: 115.1686 },
  Legian: { lat: -8.7046, lng: 115.1708 },
  Lovina: { lat: -8.1597, lng: 115.0251 },
  Negara: { lat: -8.357, lng: 114.6175 },
  "Nusa Dua": { lat: -8.8007, lng: 115.2307 },
  Pecatu: { lat: -8.795, lng: 115.135 },
  Sanur: { lat: -8.6879, lng: 115.2607 },
  Seminyak: { lat: -8.6911, lng: 115.1683 },
  Singaraja: { lat: -8.112, lng: 115.0882 },
  Tabanan: { lat: -8.541, lng: 115.125 },
  Ubud: { lat: -8.5069, lng: 115.2625 },
  Uluwatu: { lat: -8.812, lng: 115.106 },
};

/** The minimum average ratings the map filter offers. */
export const MIN_RATINGS = [3, 4, 4.5] as const;
export type MinRating = (typeof MIN_RATINGS)[number];

export const FLAG_TARGETS = ["place", "review"] as const;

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
/** Bali locals come first, so a visitor whose browser names neither language gets Indonesian. */
export const DEFAULT_LOCALE: Locale = "id";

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

/** The zoom Add a place needs before it takes the pin: a pixel is then about 2 m on Bali, so the pin lands on the right building. */
export const PIN_ZOOM = 16;

/** Opens the phone's maps app (or Google Maps on a computer) at a coordinate. */
export const DIRECTIONS_URL = "https://www.google.com/maps/search/?api=1";

/** Photos per place, and per review. */
export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_FORMATS = ["jpg", "png", "webp"] as const;
/** Where signed uploads for places and reviews land in Cloudinary. */
export const CLOUDINARY_FOLDER = "cheap-eats/places";

/** The site owner's public contact details, shown in the footer of every page. */
export const OWNER = {
  name: "Radisa Rachmadi",
  email: "radisahrachmadi@gmail.com",
  github: "https://github.com/radisahussein",
  linkedin: "https://www.linkedin.com/in/radisarachmadi",
} as const;
