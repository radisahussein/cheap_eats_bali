import { Star } from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Avatar } from "@/components/shell/avatar";
import type { ReviewItem } from "@/lib/queries/place-detail";

/** One review: who wrote it, the rating, the text and its photos; `children` is its footer of buttons. */
export async function ReviewCard({
  review,
  children,
}: {
  review: ReviewItem;
  children?: ReactNode;
}) {
  const [t, format] = await Promise.all([
    getTranslations("placePage"),
    getFormatter(),
  ]);
  return (
    <li className="border-b border-line py-4 first:pt-0">
      <div className="flex items-center gap-2">
        {review.author ? (
          <Avatar
            username={review.author.username}
            avatarUrl={review.author.avatarUrl}
          />
        ) : (
          <span
            className="size-8 rounded-full bg-skeleton"
            aria-hidden="true"
          />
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
          </p>
        </div>
      </div>
      {review.emojiTags.length > 0 && (
        <p className="mt-2 text-base">{review.emojiTags.join(" ")}</p>
      )}
      {review.body && (
        <p className="mt-2 max-w-[65ch] text-base">{review.body}</p>
      )}
      {review.photos.length > 0 && (
        <ul className="mt-3 flex gap-2">
          {review.photos.map((url) => (
            <li key={url}>
              {/* biome-ignore lint/performance/noImgElement: the address already carries Cloudinary's resize and format transformation. */}
              <img
                src={url}
                alt={t("reviewPhoto")}
                className="size-[72px] rounded-sm object-cover"
              />
            </li>
          ))}
        </ul>
      )}
      {children}
    </li>
  );
}
