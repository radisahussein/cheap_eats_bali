ALTER TABLE "flags" DROP CONSTRAINT "flags_reported_by_users_id_fk";
--> statement-breakpoint
ALTER TABLE "place_images" DROP CONSTRAINT "place_images_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "place_reactions" DROP CONSTRAINT "place_reactions_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "place_tags" DROP CONSTRAINT "place_tags_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "places" DROP CONSTRAINT "places_submitted_by_users_id_fk";
--> statement-breakpoint
ALTER TABLE "review_votes" DROP CONSTRAINT "review_votes_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "reviews" ALTER COLUMN "rating" SET DATA TYPE smallint;--> statement-breakpoint
ALTER TABLE "flags" ADD CONSTRAINT "flags_reported_by_users_id_fk" FOREIGN KEY ("reported_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place_images" ADD CONSTRAINT "place_images_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place_reactions" ADD CONSTRAINT "place_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place_tags" ADD CONSTRAINT "place_tags_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_votes" ADD CONSTRAINT "review_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "places" DROP COLUMN "score";--> statement-breakpoint
ALTER TABLE "flags" ADD CONSTRAINT "flags_target_type_target_id_reported_by_unique" UNIQUE("target_type","target_id","reported_by");--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_place_id_user_id_unique" UNIQUE("place_id","user_id");--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_range" CHECK ("reviews"."rating" between 1 and 5);