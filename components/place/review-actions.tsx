"use client";

import { ThumbsUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { toggleReviewVote } from "@/lib/actions/votes";
import { DeleteReviewButton } from "./delete-review";
import { ReportButton } from "./report";
import { signInUrl, useSaveToast } from "./use-save-toast";

const helpfulStyles =
  "pressable inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-muted tabular not-aria-pressed:hover:bg-bg aria-pressed:bg-brand-tint aria-pressed:font-semibold aria-pressed:text-brand-tint-text";

interface ReviewActionsProps {
  reviewId: string;
  placeId: string;
  helpful: number;
  voted: boolean;
  isOwn: boolean;
  signedIn: boolean;
}

/** The visitor's helpful vote, shown at once and taken back with a message if saving fails. */
function useHelpfulVote(reviewId: string, helpful: number, voted: boolean) {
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

  return { state, press, toast };
}

/** The helpful mark: a toggle when signed in, a sign-in link when not, and a plain count on your own review. */
function HelpfulMark({
  reviewId,
  placeId,
  helpful,
  voted,
  isOwn,
  signedIn,
}: ReviewActionsProps) {
  const t = useTranslations("placePage");
  const { state, press, toast } = useHelpfulVote(reviewId, helpful, voted);

  const label = t("helpful", { count: state.helpful });
  if (isOwn)
    return <span className="px-3 text-sm text-muted tabular">{label}</span>;
  const mark = (
    <>
      <ThumbsUp aria-hidden="true" className="size-4" />
      {label}
    </>
  );
  return signedIn ? (
    <>
      <button
        type="button"
        aria-pressed={state.voted}
        onClick={press}
        className={helpfulStyles}
      >
        {mark}
      </button>
      {toast}
    </>
  ) : (
    <Link href={signInUrl(placeId)} className={helpfulStyles}>
      {mark}
    </Link>
  );
}

/** The footer of one review: the helpful mark, and Report, or Delete on your own. */
export function ReviewActions(props: ReviewActionsProps) {
  const tc = useTranslations("community");
  return (
    <div className="mt-2 -ml-3 flex items-center justify-between">
      <HelpfulMark {...props} />
      {props.isOwn ? (
        <DeleteReviewButton reviewId={props.reviewId} />
      ) : (
        <ReportButton
          target={{ targetType: "review", targetId: props.reviewId }}
          label={tc("report")}
        />
      )}
    </div>
  );
}
