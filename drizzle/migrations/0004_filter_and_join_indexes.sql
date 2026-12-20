CREATE INDEX "place_images_place_id_idx" ON "place_images" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "place_images_review_id_idx" ON "place_images" USING btree ("review_id");--> statement-breakpoint
CREATE INDEX "place_tags_tag_place_id_idx" ON "place_tags" USING btree ("tag","place_id");--> statement-breakpoint
CREATE INDEX "places_area_idx" ON "places" USING btree ("area");--> statement-breakpoint
CREATE INDEX "places_cuisine_tags_idx" ON "places" USING gin ("cuisine_tags");--> statement-breakpoint
CREATE INDEX "places_submitted_by_idx" ON "places" USING btree ("submitted_by");--> statement-breakpoint
CREATE INDEX "reviews_user_id_idx" ON "reviews" USING btree ("user_id");