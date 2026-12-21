import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  decimal,
  index,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import {
  CATEGORIES,
  EMOJI_REACTIONS,
  FLAG_TARGETS,
  PLACE_STATUSES,
  PLACE_TAGS,
  PRICE_RANGES,
  ROLES,
} from "../constants";

export const roleEnum = pgEnum("role", ROLES);
export const priceRangeEnum = pgEnum("price_range", PRICE_RANGES);
export const categoryEnum = pgEnum("category", CATEGORIES);
export const placeStatusEnum = pgEnum("place_status", PLACE_STATUSES);
export const emojiEnum = pgEnum("emoji_reaction", EMOJI_REACTIONS);
export const placeTagEnum = pgEnum("place_tag", PLACE_TAGS);
export const flagTargetEnum = pgEnum("flag_target", FLAG_TARGETS);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: text("clerk_id").unique().notNull(),
  username: text("username").unique().notNull(),
  avatarUrl: text("avatar_url"),
  role: roleEnum("role").default("user").notNull(),
  suspended: boolean("suspended").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const places = pgTable(
  "places",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submittedBy: uuid("submitted_by").references(() => users.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    // The place page's readable address segment, such as warung-ayu-canggu; see lib/slug.ts.
    slug: text("slug").notNull().unique(),
    description: text("description").notNull(),
    lat: decimal("lat", { precision: 10, scale: 7 }).notNull(),
    lng: decimal("lng", { precision: 10, scale: 7 }).notNull(),
    area: text("area").notNull(),
    category: categoryEnum("category").notNull(),
    priceRange: priceRangeEnum("price_range").notNull(),
    priceNotes: text("price_notes"),
    cuisineTags: text("cuisine_tags").array().default([]),
    status: placeStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    // Set by an admin's price edit; null while prices are as the place was added, and on places from before this column.
    pricesUpdatedAt: timestamp("prices_updated_at"),
  },
  // The map's area and cuisine filters, and each person's places on their profile and in the admin list.
  (t) => [
    index("places_area_idx").on(t.area),
    index("places_cuisine_tags_idx").using("gin", t.cuisineTags),
    index("places_submitted_by_idx").on(t.submittedBy),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    placeId: uuid("place_id")
      .references(() => places.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    rating: smallint("rating").notNull(),
    emojiTags: text("emoji_tags").array().default([]),
    body: text("body"),
    isAnonymous: boolean("is_anonymous").default(false).notNull(),
    status: placeStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    unique().on(t.placeId, t.userId),
    // A person's reviews on their profile; the unique key above serves a place's reviews.
    index("reviews_user_id_idx").on(t.userId),
    check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  ],
);

export const placeImages = pgTable(
  "place_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    placeId: uuid("place_id")
      .references(() => places.id, { onDelete: "cascade" })
      .notNull(),
    reviewId: uuid("review_id").references(() => reviews.id, {
      onDelete: "cascade",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    cloudinaryId: text("cloudinary_id").notNull(),
    url: text("url").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  // A place's photos and each review's photos on the place page.
  (t) => [
    index("place_images_place_id_idx").on(t.placeId),
    index("place_images_review_id_idx").on(t.reviewId),
  ],
);

export const placeReactions = pgTable(
  "place_reactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    placeId: uuid("place_id")
      .references(() => places.id, { onDelete: "cascade" })
      .notNull(),
    emoji: emojiEnum("emoji").notNull(),
    ipHash: text("ip_hash").notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique().on(t.placeId, t.ipHash, t.emoji)],
);

export const placeTags = pgTable(
  "place_tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    placeId: uuid("place_id")
      .references(() => places.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    tag: placeTagEnum("tag").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    unique().on(t.placeId, t.userId, t.tag),
    // The map's tag filter looks places up by tag.
    index("place_tags_tag_place_id_idx").on(t.tag, t.placeId),
  ],
);

export const reviewVotes = pgTable(
  "review_votes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .references(() => reviews.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique().on(t.reviewId, t.userId)],
);

export const flags = pgTable(
  "flags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    targetType: flagTargetEnum("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    reportedBy: uuid("reported_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reason: text("reason").notNull(),
    resolved: boolean("resolved").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique().on(t.targetType, t.targetId, t.reportedBy)],
);

export const usersRelations = relations(users, ({ many }) => ({
  places: many(places),
  reviews: many(reviews),
  placeTags: many(placeTags),
  reviewVotes: many(reviewVotes),
}));

export const placesRelations = relations(places, ({ one, many }) => ({
  submitter: one(users, {
    fields: [places.submittedBy],
    references: [users.id],
  }),
  reviews: many(reviews),
  images: many(placeImages),
  reactions: many(placeReactions),
  tags: many(placeTags),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  place: one(places, { fields: [reviews.placeId], references: [places.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
  images: many(placeImages),
  votes: many(reviewVotes),
}));
