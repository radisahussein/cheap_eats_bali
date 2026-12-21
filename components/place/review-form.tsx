"use client";

import { CircleAlert, LoaderCircle, MessageSquareText } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CharCount } from "@/components/submit/field";
import { PhotoField, type PhotoItem } from "@/components/submit/photo-field";
import { buttonStyles } from "@/components/ui/styles";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { Link, useRouter } from "@/i18n/navigation";
import { submitReview } from "@/lib/actions/reviews";
import { track } from "@/lib/analytics-events";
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

interface Draft {
  rating: number;
  emoji: EmojiReaction[];
  body: string;
  anonymous: boolean;
}

const EMPTY: Draft = { rating: 0, emoji: [], body: "", anonymous: false };

/** Opens on the "Write a review" button's event and moves focus to the form's heading. */
function useOpenOnEvent() {
  const heading = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_REVIEW_FORM, show);
    return () => window.removeEventListener(OPEN_REVIEW_FORM, show);
  }, []);
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open]);
  return { open, setOpen, heading };
}

/** What the person has written so far; reset() also frees the photo previews. */
function useDraft() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  return {
    draft,
    photos,
    setPhotos,
    change: (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch })),
    reset() {
      for (const item of photos) URL.revokeObjectURL(item.preview);
      setDraft(EMPTY);
      setPhotos([]);
    },
  };
}

/** Checks and posts the draft. A missing rating moves focus to the stars, where its message shows. */
function useSendReview(
  placeId: string,
  { draft, photos }: ReturnType<typeof useDraft>,
  onPosted: () => void,
) {
  const t = useTranslations("community");
  const tSubmit = useTranslations("submit");
  const stars = useRef<HTMLDivElement>(null);
  const [triedUnrated, setTriedUnrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setTriedUnrated(draft.rating === 0);
    if (draft.rating === 0) {
      stars.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
      return;
    }
    if (photos.some((item) => item.status !== "done"))
      return setError(tSubmit("errors.photos"));
    setError(null);
    setBusy(true);
    try {
      const result = await submitReview({
        placeId,
        rating: draft.rating,
        emojiTags: draft.emoji,
        body: draft.body,
        isAnonymous: draft.anonymous,
        photos: photos.flatMap((item) => (item.photo ? [item.photo] : [])),
      });
      if (!result.success) throw new Error(result.error);
      track("review_submitted", { place_id: placeId });
      onPosted();
    } catch {
      setError(t("sendFailed"));
    } finally {
      setBusy(false);
    }
  }

  // The rating message goes once a star is chosen, without another send.
  const ratingMissing = triedUnrated && draft.rating === 0;
  return { stars, ratingMissing, error, setError, busy, send };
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
  const router = useRouter();
  const { say, toast } = useSaveToast();
  const form = useOpenOnEvent();
  const review = useDraft();
  const sending = useSendReview(placeId, review, () => {
    say(t("reviewPosted"));
    form.setOpen(false);
    review.reset();
    router.refresh();
  });

  // Hidden rather than unmounted when closed, so chosen photos keep their previews and uploads.
  return (
    <>
      <form
        hidden={!form.open}
        onSubmit={sending.send}
        noValidate
        className="mb-6 flex flex-col gap-5 rounded-lg border border-line bg-surface p-4"
      >
        <h3
          ref={form.heading}
          tabIndex={-1}
          className="text-lg font-semibold focus:outline-none"
        >
          {t("formTitle")}
        </h3>
        <DraftFields
          review={review}
          sending={sending}
          photosEnabled={photosEnabled}
        />
        {sending.error && <FormError id="review-error" text={sending.error} />}
        <FormButtons busy={sending.busy} onCancel={() => form.setOpen(false)} />
      </form>
      {toast}
    </>
  );
}

/** The fields that edit the draft, each with its own message. */
function DraftFields({
  review,
  sending,
  photosEnabled,
}: {
  review: ReturnType<typeof useDraft>;
  sending: ReturnType<typeof useSendReview>;
  photosEnabled: boolean;
}) {
  const t = useTranslations("community");
  const tSubmit = useTranslations("submit");
  return (
    <>
      <RatingField
        starsRef={sending.stars}
        value={review.draft.rating}
        onChange={(rating) => review.change({ rating })}
        missing={sending.ratingMissing}
      />
      <EmojiField
        chosen={review.draft.emoji}
        onChange={(emoji) => review.change({ emoji })}
      />
      <BodyField
        value={review.draft.body}
        onChange={(body) => review.change({ body })}
      />
      {photosEnabled && (
        <ReviewPhotosField
          items={review.photos}
          onChange={review.setPhotos}
          onInvalid={() => sending.setError(tSubmit("errors.photoInvalid"))}
        />
      )}
      <label className="flex min-h-11 items-center gap-3 text-base">
        <input
          type="checkbox"
          checked={review.draft.anonymous}
          onChange={(e) => review.change({ anonymous: e.target.checked })}
          className="size-5 accent-brand"
        />
        {t("anonymous")}
      </label>
    </>
  );
}

function FormError({ id, text }: { id: string; text: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-center gap-2 text-sm text-danger"
    >
      <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
      {text}
    </p>
  );
}

function RatingField({
  starsRef,
  value,
  onChange,
  missing,
}: {
  starsRef: React.Ref<HTMLDivElement>;
  value: number;
  onChange: (rating: number) => void;
  missing: boolean;
}) {
  const t = useTranslations("community");
  return (
    <div ref={starsRef} className="flex flex-col gap-1">
      <p className="text-sm font-medium">{t("ratingLegend")}</p>
      <RatingInput
        value={value}
        onChange={onChange}
        describedBy={missing ? "review-rating-error" : undefined}
      />
      {missing && (
        <FormError id="review-rating-error" text={t("ratingRequired")} />
      )}
    </div>
  );
}

/** Up to MAX_EMOJI emoji; a press past the limit changes nothing. */
function EmojiField({
  chosen,
  onChange,
}: {
  chosen: EmojiReaction[];
  onChange: (emoji: EmojiReaction[]) => void;
}) {
  const t = useTranslations("community");
  const toggle = (e: EmojiReaction) =>
    onChange(
      chosen.includes(e)
        ? chosen.filter((x) => x !== e)
        : chosen.length < MAX_EMOJI
          ? [...chosen, e]
          : chosen,
    );
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{t("emojiLegend")}</legend>
      <div className="flex flex-wrap gap-2">
        {EMOJI_REACTIONS.map((e) => (
          <ToggleChip
            key={e}
            pressed={chosen.includes(e)}
            onToggle={() => toggle(e)}
          >
            <span aria-hidden="true">{e}</span>
            {t(`reaction.${e}`)}
          </ToggleChip>
        ))}
      </div>
    </fieldset>
  );
}

function BodyField({
  value,
  onChange,
}: {
  value: string;
  onChange: (body: string) => void;
}) {
  const t = useTranslations("community");
  return (
    <div>
      <label htmlFor="review-body" className="text-sm font-medium">
        {t("bodyLabel")}
      </label>
      <textarea
        id="review-body"
        value={value}
        maxLength={MAX_BODY}
        rows={4}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full max-w-[65ch] rounded-md border-[1.5px] border-line-strong bg-surface p-3 text-base"
      />
      <CharCount count={value.length} max={MAX_BODY} />
    </div>
  );
}

function ReviewPhotosField(props: React.ComponentProps<typeof PhotoField>) {
  const t = useTranslations("submit");
  return (
    <fieldset aria-describedby="review-photos-note">
      <legend className="mb-2 text-sm font-medium">{t("photos")}</legend>
      <p id="review-photos-note" className="mb-2 text-sm text-muted">
        {t("photosHint", { max: MAX_PHOTOS })}
      </p>
      <PhotoField {...props} />
    </fieldset>
  );
}

function FormButtons({
  busy,
  onCancel,
}: {
  busy: boolean;
  onCancel: () => void;
}) {
  const t = useTranslations("community");
  return (
    <div className="flex gap-2">
      <button
        type="submit"
        aria-busy={busy}
        className={`${buttonStyles.primary} flex-1 lg:flex-none`}
      >
        {busy && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {busy ? t("sending") : t("submit")}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className={buttonStyles.secondary}
      >
        {t("cancel")}
      </button>
    </div>
  );
}
