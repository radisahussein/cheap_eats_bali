"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toggleReaction } from "@/lib/actions/reactions";
import { EMOJI_REACTIONS, type EmojiReaction } from "@/lib/constants";
import { useSaveToast } from "./use-save-toast";

// A spring, not keyframes: a second tap mid-pop carries on from the current scale instead of restarting.
const POP = { type: "spring", duration: 0.2, bounce: 0.3 } as const;
const POP_SCALE = 1.12;

interface State {
  counts: Record<string, number>;
  mine: EmojiReaction[];
}

/** Reaction counts that change on press and roll back with a toast if the save fails. */
function useReactions(
  placeId: string,
  counts: { emoji: EmojiReaction; count: number }[],
  mine: EmojiReaction[],
) {
  const { fail, toast } = useSaveToast();
  const [state, setState] = useState<State>({
    counts: Object.fromEntries(counts.map((c) => [c.emoji, c.count])),
    mine,
  });
  const [popped, setPopped] = useState<EmojiReaction | null>(null);

  async function press(emoji: EmojiReaction) {
    const before = state;
    const on = !before.mine.includes(emoji);
    setState({
      counts: {
        ...before.counts,
        [emoji]: (before.counts[emoji] ?? 0) + (on ? 1 : -1),
      },
      mine: on
        ? [...before.mine, emoji]
        : before.mine.filter((e) => e !== emoji),
    });
    setPopped(on ? emoji : null);
    try {
      const result = await toggleReaction({ placeId, emoji });
      if (!result.success) throw new Error(result.error);
    } catch {
      setState(before);
      fail();
    }
  }

  return { state, popped, settle: () => setPopped(null), press, toast };
}

/** Six emoji buttons in one row; a count shows once someone has used it. Signed-out visitors can press them. */
export function ReactionsBar({
  placeId,
  counts,
  mine,
}: {
  placeId: string;
  counts: { emoji: EmojiReaction; count: number }[];
  mine: EmojiReaction[];
}) {
  const t = useTranslations("community");
  const reactions = useReactions(placeId, counts, mine);
  return (
    <fieldset className="grid min-w-0 grid-cols-6 gap-1.5">
      <legend className="sr-only">{t("reactions")}</legend>
      {EMOJI_REACTIONS.map((emoji) => (
        <ReactionButton
          key={emoji}
          emoji={emoji}
          count={reactions.state.counts[emoji] ?? 0}
          pressed={reactions.state.mine.includes(emoji)}
          popped={reactions.popped === emoji}
          onPress={() => reactions.press(emoji)}
          onPopped={reactions.settle}
        />
      ))}
      {reactions.toast}
    </fieldset>
  );
}

function ReactionButton({
  emoji,
  count,
  pressed,
  popped,
  onPress,
  onPopped,
}: {
  emoji: EmojiReaction;
  count: number;
  pressed: boolean;
  popped: boolean;
  onPress: () => void;
  onPopped: () => void;
}) {
  const t = useTranslations("community");
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={t("reactionLabel", { label: t(`reaction.${emoji}`), count })}
      onClick={onPress}
      className="pressable flex h-11 min-w-0 items-center justify-center gap-1 rounded-full border-[1.5px] border-line-strong text-base text-text not-aria-pressed:hover:bg-bg aria-pressed:border-brand aria-pressed:bg-brand-tint aria-pressed:text-brand-tint-text"
    >
      {/* MotionConfig skips the scale for reduced motion. */}
      <motion.span
        aria-hidden="true"
        className="inline-block"
        animate={{ scale: popped ? POP_SCALE : 1 }}
        transition={POP}
        onAnimationComplete={() => popped && onPopped()}
      >
        {emoji}
      </motion.span>
      {count > 0 && (
        <span
          aria-hidden="true"
          className={`text-sm tabular ${pressed ? "font-semibold" : ""}`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
