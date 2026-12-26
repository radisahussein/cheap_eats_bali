import { ArrowLeft, ExternalLink } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { areaSlug } from "@/lib/areas";
import { AREAS } from "@/lib/constants";
import { env, usesCloudinary } from "@/lib/env";
import { priceBoard } from "@/lib/price-board";
import type { PlaceDetail } from "@/lib/queries/place-detail";
import type { ViewerState } from "@/lib/queries/viewer-state";
import { DirectionsLink } from "./directions-link";
import { MiniMap } from "./mini-map";
import { PriceBoardRows } from "./price-board-rows";
import { PriceTag } from "./price-tag";
import { Rating } from "./rating";
import { ReviewActions } from "./review-actions";
import { ReviewCard } from "./review-card";
import { ReviewForm } from "./review-form";

export const sectionHeading =
  "mt-8 mb-3 text-lg font-semibold tracking-[-0.005em]";

/** Phones have no map beside the page, so a link above the title opens this place on it again. */
export async function MapLink({
  placeId,
  className,
}: {
  placeId: string;
  className: string;
}) {
  const t = await getTranslations("placePage");
  return (
    <div className={className}>
      <Link
        href={`/map?place=${placeId}`}
        className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-sm px-2 text-sm font-semibold text-brand-text"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("mapLink")}
      </Link>
    </div>
  );
}

/** The area's name, as a link to its page when the area is one of the fixed ones. */
function AreaLink({ area }: { area: string }) {
  const known = AREAS.find((name) => name === area);
  if (!known) return area;
  return (
    <Link
      href={`/areas/${areaSlug(known)}`}
      className="underline underline-offset-[3px]"
    >
      {area}
    </Link>
  );
}

async function AddedBy({ username }: { username: string }) {
  const t = await getTranslations("placePage");
  return t.rich("addedBy", {
    username,
    user: (chunks) => (
      <Link
        href={`/profile/${encodeURIComponent(username)}`}
        className="underline underline-offset-[3px]"
      >
        {chunks}
      </Link>
    ),
  });
}

/** Name, kind, area, who added it, price range and rating. */
export async function PlaceTitle({
  place,
  className,
}: {
  place: PlaceDetail;
  className: string;
}) {
  const tPlace = await getTranslations("place");
  return (
    <div className={className}>
      <h1 className="font-display text-display-sm font-bold text-balance lg:text-display">
        {place.name}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {tPlace(`category.${place.category}`)} · <AreaLink area={place.area} />
        {place.submitter && (
          <>
            {" · "}
            <AddedBy username={place.submitter.username} />
          </>
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PriceTag
          range={place.priceRange}
          label={tPlace(`priceFull.${place.priceRange}`)}
        />
        <Rating rating={place.rating} reviewCount={place.reviewCount} />
      </div>
    </div>
  );
}

/** The price list and the day it was last set. */
export async function PriceSection({
  place,
  className,
}: {
  place: PlaceDetail;
  className: string;
}) {
  const [t, format] = await Promise.all([
    getTranslations("placePage"),
    getFormatter(),
  ]);
  const board = priceBoard(place.priceNotes);
  return (
    <section aria-labelledby="price" className={className}>
      <h2 id="price" className={sectionHeading}>
        {t("price")}
      </h2>
      {board.length > 0 ? (
        <>
          <PriceBoardRows rows={board} />
          <p className="mt-2 text-sm text-muted">
            {t("pricesAsOf", {
              date: format.dateTime(place.pricesUpdatedAt, {
                dateStyle: "medium",
              }),
            })}
          </p>
        </>
      ) : (
        <p className="text-base text-muted">{t("noPrices")}</p>
      )}
    </section>
  );
}

export async function LocationSection({
  place,
  className,
}: {
  place: PlaceDetail;
  className: string;
}) {
  const [t, tPlace] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("place"),
  ]);
  return (
    <section aria-labelledby="location" className={className}>
      <h2 id="location" className={`${sectionHeading} lg:mt-8`}>
        {t("location")}
      </h2>
      <MiniMap
        points={[
          {
            lat: place.lat,
            lng: place.lng,
            priceRange: place.priceRange,
            label: tPlace(`priceShort.${place.priceRange}`),
          },
        ]}
        tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
        attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
        className="h-40 lg:h-[200px]"
      />
      <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        {place.area}
        <DirectionsLink
          place={place}
          from="location"
          className="inline-flex items-center gap-1 text-brand-text underline underline-offset-[3px]"
        >
          {t("openInMaps")}
          <ExternalLink aria-hidden="true" className="size-4" />
        </DirectionsLink>
      </p>
    </section>
  );
}

export async function ReviewsSection({
  place,
  viewer,
  signedIn,
  className,
}: {
  place: PlaceDetail;
  viewer: ViewerState;
  signedIn: boolean;
  className: string;
}) {
  const t = await getTranslations("placePage");
  return (
    <section aria-labelledby="reviews" className={className}>
      <h2 id="reviews" className={sectionHeading}>
        {t("reviews")}{" "}
        <span className="font-normal text-muted tabular">
          {place.reviewCount}
        </span>
      </h2>
      {/* Mounted for every signed-in viewer, even after they reviewed: the refresh that follows posting
          must not unmount the form, or its "Review posted." toast goes with it. Only the button opens it. */}
      {signedIn && (
        <ReviewForm placeId={place.id} photosEnabled={usesCloudinary} />
      )}
      {place.reviews.length > 0 ? (
        <ul>
          {place.reviews.map((review) => (
            <ReviewCard key={review.id} review={review}>
              <ReviewActions
                reviewId={review.id}
                placeId={place.id}
                helpful={review.helpful}
                voted={viewer.votedReviewIds.includes(review.id)}
                isOwn={viewer.ownReviewIds.includes(review.id)}
                signedIn={signedIn}
              />
            </ReviewCard>
          ))}
        </ul>
      ) : (
        <p className="text-base text-muted">{t("noReviews")}</p>
      )}
    </section>
  );
}
