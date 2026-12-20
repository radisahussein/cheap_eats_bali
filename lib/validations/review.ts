import { z } from "zod";
import { EMOJI_REACTIONS } from "../constants";
import { photosSchema } from "./place";

export const reviewSchema = z.object({
  placeId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  emojiTags: z.array(z.enum(EMOJI_REACTIONS)).max(3).default([]),
  body: z.string().trim().max(2000).optional(),
  isAnonymous: z.boolean().default(false),
  photos: photosSchema,
});

export const reactionSchema = z.object({
  placeId: z.uuid(),
  emoji: z.enum(EMOJI_REACTIONS),
});
