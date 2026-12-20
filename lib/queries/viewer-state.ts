import { and, eq, inArray } from "drizzle-orm";
import type { EmojiReaction, PlaceTag } from "../constants";
import { db } from "../db";
import { placeReactions, placeTags, reviews, reviewVotes } from "../db/schema";

/** What the current visitor has already done on a place, so its buttons show as pressed. */
export interface ViewerState {
  reactions: EmojiReaction[];
  tags: PlaceTag[];
  /** Reviews on this place the visitor wrote, anonymous ones included. */
  ownReviewIds: string[];
  votedReviewIds: string[];
}

/** What a signed-in visitor did on a place: the tags they added, their reviews and their helpful votes. */
async function memberMarks(
  placeId: string,
  userId: string,
  reviewIds: string[],
): Promise<Omit<ViewerState, "reactions">> {
  const [tags, own, votes] = await Promise.all([
    db
      .select({ tag: placeTags.tag })
      .from(placeTags)
      .where(and(eq(placeTags.placeId, placeId), eq(placeTags.userId, userId))),
    db
      .select({ id: reviews.id })
      .from(reviews)
      .where(and(eq(reviews.placeId, placeId), eq(reviews.userId, userId))),
    reviewIds.length === 0
      ? []
      : db
          .select({ id: reviewVotes.reviewId })
          .from(reviewVotes)
          .where(
            and(
              eq(reviewVotes.userId, userId),
              inArray(reviewVotes.reviewId, reviewIds),
            ),
          ),
  ]);
  return {
    tags: tags.map((t) => t.tag),
    ownReviewIds: own.map((r) => r.id),
    votedReviewIds: votes.map((v) => v.id),
  };
}

export async function getViewerState(
  placeId: string,
  userId: string | null,
  reactorHash: string,
  reviewIds: string[],
): Promise<ViewerState> {
  const reactions = await db
    .select({ emoji: placeReactions.emoji })
    .from(placeReactions)
    .where(
      and(
        eq(placeReactions.placeId, placeId),
        eq(placeReactions.ipHash, reactorHash),
      ),
    );
  const marks = userId
    ? await memberMarks(placeId, userId, reviewIds)
    : { tags: [], ownReviewIds: [], votedReviewIds: [] };
  return { reactions: reactions.map((r) => r.emoji), ...marks };
}
