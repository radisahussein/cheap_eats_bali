import { z } from "zod";
import { FLAG_TARGETS } from "../constants";

export const moderationSchema = z.object({
  targetType: z.enum(FLAG_TARGETS),
  targetId: z.uuid(),
  decision: z.enum(["keep", "remove", "restore"]),
});

export const userAccessSchema = z.object({
  userId: z.uuid(),
  change: z.enum(["promote", "demote", "suspend", "reinstate"]),
});

export type ModerationInput = z.infer<typeof moderationSchema>;
export type UserAccessInput = z.infer<typeof userAccessSchema>;
