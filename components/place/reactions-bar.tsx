"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toggleReaction } from "@/lib/actions/reactions";
import { EMOJI_REACTIONS, type EmojiReaction } from "@/lib/constants";
import { useSaveToast } from "./use-save-toast";

// The press pop takes 260 ms on the app's --ease-out curve.
const POP = { duration: 0.26, ease: [0.23, 1, 0.32, 1] } as const;

interface State {
  counts: Record<string, number>;
  mine: EmojiReaction[];
}

/** Six emoji buttons that count instantly and roll back if the save fails; signed-out visitors can press them. */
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
  const { say: _, fail, toast } = useSaveToast();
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

  return (
    <fieldset className="grid min-w-0 grid-cols-3 gap-2">
      <legend className="sr-only">{t("reactions")}</legend>
      {EMOJI_REACTIONS.map((emoji) => {
        const count = state.counts[emoji] ?? 0;
        const pressed = state.mine.includes(emoji);
        return (
          <button
            key={emoji}
            type="button"
            aria-pressed={pressed}
            aria-label={t("reactionLabel", {
              label: t(`reaction.${emoji}`),
              count,
            })}
            onClick={() => press(emoji)}
            className="pressable flex h-10 min-w-[52px] items-center justify-center gap-1.5 rounded-full border-[1.5px] border-line-strong px-3 text-base text-text not-aria-pressed:hover:bg-bg aria-pressed:border-brand aria-pressed:bg-brand-tint aria-pressed:text-brand-tint-text"
          >
            {/* A pressed reaction pops once; MotionConfig skips the scale for reduced motion. */}
            <motion.span
              aria-hidden="true"
              className="inline-block"
              animate={{ scale: popped === emoji ? [1, 1.25, 1] : 1 }}
              transition={POP}
              onAnimationComplete={() => setPopped(null)}
            >
              {emoji}
            </motion.span>
            <span
              aria-hidden="true"
              className={`text-sm tabular ${pressed ? "font-semibold" : ""}`}
            >
              {count}
            </span>
          </button>
        );
      })}
      {toast}
    </fieldset>
  );
}
