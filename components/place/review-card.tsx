import { Star } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Avatar } from "@/components/shell/avatar";
import { Link } from "@/i18n/navigation";
import type { ReviewItem } from "@/lib/queries/place-detail";
import { ReviewPhotos } from "./review-photos";

/**
 * One review: who wrote it, the rating, the text and its photos; `children` is its footer of buttons. On a profile,
 * where every review has the same writer, `place` puts the reviewed place's name where the writer would be, and the
 * rating line marks a review its writer posted without their name.
 */
export function ReviewCard({
  review,
  place,
  children,
}: {
  review: ReviewItem;
  place?: { id: string; name: string };
  children?: ReactNode;
}) {
  return (
    <li className="border-b border-line py-4 first:pt-0">
      {place ? (
        <div>
          <p className="text-md font-semibold">
            {/* The padding gives the one-line link a 44px target without spacing the rating line away from it. */}
            <Link
              href={`/places/${place.id}`}
              className="-my-2.5 inline-block py-2.5 text-brand-text hover:underline"
            >
              {place.name}
            </Link>
          </p>
          <RatingLine review={review} markAnonymous />
        </div>
      ) : (
        <Byline review={review} />
      )}
      {review.emojiTags.length > 0 && (
        <p className="mt-2 text-base">{review.emojiTags.join(" ")}</p>
      )}
      {review.body && (
        <p className="mt-2 max-w-[65ch] text-base">{review.body}</p>
      )}
      {review.photos.length > 0 && <ReviewPhotos urls={review.photos} />}
      {children}
    </li>
  );
}

async function Byline({ review }: { review: ReviewItem }) {
  const t = await getTranslations("placePage");
  return (
    <div className="flex items-center gap-2">
      {review.author ? (
        <Avatar
          username={review.author.username}
          avatarUrl={review.author.avatarUrl}
        />
      ) : (
        <span className="size-8 rounded-full bg-skeleton" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="truncate text-base font-semibold">
          {review.author ? (
            <Link
              href={`/profile/${encodeURIComponent(review.author.username)}`}
              className="hover:underline"
            >
              @{review.author.username}
            </Link>
          ) : (
            t("anonymous")
          )}
        </p>
        <RatingLine review={review} />
      </div>
    </div>
  );
}

async function RatingLine({
  review,
  markAnonymous = false,
}: {
  review: ReviewItem;
  markAnonymous?: boolean;
}) {
  const format = await getFormatter();
  const t = await getTranslations("placePage");
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <span role="img" aria-label={`${review.rating}/5`} className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            aria-hidden="true"
            className={`size-3.5 ${n <= review.rating ? "fill-star text-star" : "text-line-strong"}`}
          />
        ))}
      </span>
      <time dateTime={review.createdAt.toISOString()}>
        {format.relativeTime(review.createdAt)}
      </time>
      {markAnonymous && !review.author && (
        <>
          <span aria-hidden="true">·</span>
          <span>{t("anonymous")}</span>
        </>
      )}
    </p>
  );
}
