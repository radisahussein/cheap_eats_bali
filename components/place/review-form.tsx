"use client";

import { CircleAlert, LoaderCircle, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { PhotoField, type PhotoItem } from "@/components/submit/photo-field";
import { buttonStyles } from "@/components/ui/styles";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { submitReview } from "@/lib/actions/reviews";
import {
  EMOJI_REACTIONS,
  type EmojiReaction,
  MAX_PHOTOS,
} from "@/lib/constants";
import { RatingInput } from "./rating-input";
import { signInUrl, useSaveToast } from "./use-save-toast";

/** Fired by the "Write a review" button in the actions row to open the form further down. */
const OPEN_REVIEW_FORM = "open-review-form";
const MAX_EMOJI = 3;
const MAX_BODY = 2000;

/** The "Write a review" button: a sign-in link when signed out, otherwise it opens the review form. */
export function ReviewButton({
  placeId,
  signedIn,
  className,
}: {
  placeId: string;
  signedIn: boolean;
  className: string;
}) {
  const t = useTranslations("community");
  const content = (
    <>
      <MessageSquareText aria-hidden="true" />
      {t("writeReview")}
    </>
  );
  return signedIn ? (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_REVIEW_FORM))}
    >
      {content}
    </button>
  ) : (
    <Link href={signInUrl(placeId)} className={className}>
      {content}
    </Link>
  );
}

/** The inline review form of the reviews section; it opens from the button and keeps what was typed if sending fails or it is closed. */
export function ReviewForm({
  placeId,
  photosEnabled,
}: {
  placeId: string;
  photosEnabled: boolean;
}) {
  const t = useTranslations("community");
  const tSubmit = useTranslations("submit");
  const router = useRouter();
  const { say, toast } = useSaveToast();
  const heading = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [emoji, setEmoji] = useState<EmojiReaction[]>([]);
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_REVIEW_FORM, show);
    return () => window.removeEventListener(OPEN_REVIEW_FORM, show);
  }, []);
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (rating === 0) return setError(t("ratingRequired"));
    if (photos.some((item) => item.status !== "done"))
      return setError(tSubmit("errors.photos"));
    setError(null);
    setBusy(true);
    try {
      const result = await submitReview({
        placeId,
        rating,
        emojiTags: emoji,
        body,
        isAnonymous: anonymous,
        photos: photos.flatMap((item) => (item.photo ? [item.photo] : [])),
      });
      if (!result.success) throw new Error(result.error);
      say(t("reviewPosted"));
      setOpen(false);
      reset();
      router.refresh();
    } catch {
      setError(t("sendFailed"));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    for (const item of photos) URL.revokeObjectURL(item.preview);
    setRating(0);
    setEmoji([]);
    setBody("");
    setAnonymous(false);
    setPhotos([]);
  }

  // Hidden rather than unmounted when closed, so chosen photos keep their previews and uploads.
  return (
    <>
      <form
        hidden={!open}
        onSubmit={send}
        noValidate
        className="mb-6 flex flex-col gap-5 rounded-lg border border-line bg-surface p-4"
      >
        <h3
          ref={heading}
          tabIndex={-1}
          className="text-lg font-semibold focus:outline-none"
        >
          {t("formTitle")}
        </h3>
        <div>
          <p className="mb-1 text-sm font-medium">{t("ratingLegend")}</p>
          <RatingInput
            value={rating}
            onChange={(n) => {
              setRating(n);
              setError(null);
            }}
            describedBy={error ? "review-error" : undefined}
          />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            {t("emojiLegend")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {EMOJI_REACTIONS.map((e) => (
              <ToggleChip
                key={e}
                pressed={emoji.includes(e)}
                onToggle={() =>
                  setEmoji(
                    emoji.includes(e)
                      ? emoji.filter((x) => x !== e)
                      : emoji.length < MAX_EMOJI
                        ? [...emoji, e]
                        : emoji,
                  )
                }
              >
                <span aria-hidden="true">{e}</span>
                {t(`reaction.${e}`)}
              </ToggleChip>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="review-body" className="text-sm font-medium">
            {t("bodyLabel")}
          </label>
          <textarea
            id="review-body"
            value={body}
            maxLength={MAX_BODY}
            rows={4}
            onChange={(e) => setBody(e.target.value)}
            className="mt-2 w-full max-w-[65ch] rounded-md border-[1.5px] border-line-strong bg-surface p-3 text-base"
          />
          <p className="mt-1 text-sm text-muted tabular">
            {t("bodyCount", { count: body.length, max: MAX_BODY })}
          </p>
        </div>
        <fieldset
          aria-describedby={photosEnabled ? "review-photos-note" : undefined}
        >
          <legend className="mb-2 text-sm font-medium">
            {tSubmit("photos")}
          </legend>
          <PhotoField
            enabled={photosEnabled}
            items={photos}
            onChange={setPhotos}
            onInvalid={() => setError(tSubmit("errors.photoInvalid"))}
          />
          {photosEnabled && (
            <p id="review-photos-note" className="mt-1 text-sm text-muted">
              {tSubmit("photosHint", { max: MAX_PHOTOS })}
            </p>
          )}
        </fieldset>
        <label className="flex min-h-11 items-center gap-3 text-base">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="size-5 accent-brand"
          />
          {t("anonymous")}
        </label>
        {error && (
          <p
            id="review-error"
            role="alert"
            className="flex items-center gap-2 text-sm text-danger"
          >
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            aria-busy={busy}
            className={`${buttonStyles.primary} flex-1 lg:flex-none`}
          >
            {busy && (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            )}
            {busy ? t("sending") : t("submit")}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={buttonStyles.secondary}
          >
            {t("cancel")}
          </button>
        </div>
      </form>
      {toast}
    </>
  );
}
