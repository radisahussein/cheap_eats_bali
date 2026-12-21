ALTER TABLE "places" ADD COLUMN "slug" text;--> statement-breakpoint
-- Existing places get name-and-area slugs; a repeated one gets -2, -3 and so on, oldest first.
UPDATE "places" SET "slug" = "slugs"."slug" FROM (
  SELECT "id", "base" || CASE WHEN "rank" > 1 THEN '-' || "rank" ELSE '' END AS "slug"
  FROM (
    SELECT "id", "base", row_number() OVER (PARTITION BY "base" ORDER BY "created_at", "id") AS "rank"
    FROM (
      SELECT "id", "created_at", trim(both '-' from lower(regexp_replace("name" || '-' || "area", '[^a-zA-Z0-9]+', '-', 'g'))) AS "base"
      FROM "places"
    ) AS "bases"
  ) AS "ranked"
) AS "slugs" WHERE "places"."id" = "slugs"."id";--> statement-breakpoint
ALTER TABLE "places" ALTER COLUMN "slug" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_slug_unique" UNIQUE("slug");
