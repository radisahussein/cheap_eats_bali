"use client";

import { ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toggleReviewVote } from "@/lib/actions/votes";
import { DeleteReviewButton } from "./delete-review";
import { ReportButton } from "./report";
import { signInUrl, useSaveToast } from "./use-save-toast";

const helpfulStyles =
  "pressable inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-muted tabular not-aria-pressed:hover:bg-bg aria-pressed:bg-brand-tint aria-pressed:font-semibold aria-pressed:text-brand-tint-text";

/** The footer of one review: the helpful mark (not on your own review), and Report, or Delete on your own. */
export function ReviewActions({
  reviewId,
  placeId,
  helpful,
  voted,
  isOwn,
  signedIn,
}: {
  reviewId: string;
  placeId: string;
  helpful: number;
  voted: boolean;
  isOwn: boolean;
  signedIn: boolean;
}) {
  const t = useTranslations("placePage");
  const tc = useTranslations("community");
  const { fail, toast } = useSaveToast();
  const [state, setState] = useState({ helpful, voted });

  async function press() {
    const before = state;
    setState({
      helpful: before.helpful + (before.voted ? -1 : 1),
      voted: !before.voted,
    });
    try {
      const result = await toggleReviewVote(reviewId);
      if (!result.success) throw new Error(result.error);
    } catch {
      setState(before);
      fail();
    }
  }

  const label = t("helpful", { count: state.helpful });
  return (
    <div className="mt-2 -ml-3 flex items-center justify-between">
      {isOwn ? (
        <span className="px-3 text-sm text-muted tabular">{label}</span>
      ) : signedIn ? (
        <button
          type="button"
          aria-pressed={state.voted}
          onClick={press}
          className={helpfulStyles}
        >
          <ThumbsUp aria-hidden="true" className="size-4" />
          {label}
        </button>
      ) : (
        <Link href={signInUrl(placeId)} className={helpfulStyles}>
          <ThumbsUp aria-hidden="true" className="size-4" />
          {label}
        </Link>
      )}
      {isOwn ? (
        <DeleteReviewButton reviewId={reviewId} />
      ) : (
        <ReportButton
          target={{ targetType: "review", targetId: reviewId }}
          label={tc("report")}
        />
      )}
      {toast}
    </div>
  );
}
