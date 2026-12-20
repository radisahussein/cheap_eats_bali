import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { cache } from "react";
import { z } from "zod";
import { FlashToast } from "@/components/place/flash-toast";
import { MiniMap } from "@/components/place/mini-map";
import { PhotoStrip } from "@/components/place/photo-strip";
import { PlaceActions } from "@/components/place/place-actions";
import { PriceBoardRows } from "@/components/place/price-board-rows";
import { PriceTag } from "@/components/place/price-tag";
import { Rating } from "@/components/place/rating";
import { ReactionsBar } from "@/components/place/reactions-bar";
import { ReportButton } from "@/components/place/report";
import { ReviewActions } from "@/components/place/review-actions";
import { ReviewCard } from "@/components/place/review-card";
import { ReviewButton, ReviewForm } from "@/components/place/review-form";
import { TagSection } from "@/components/place/tag-section";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";
import { getCurrentUser } from "@/lib/auth";
import { DIRECTIONS_URL } from "@/lib/constants";
import { env, usesCloudinary } from "@/lib/env";
import { priceBoard } from "@/lib/price-board";
import { getPlaceDetail } from "@/lib/queries/place-detail";
import { getViewerState } from "@/lib/queries/viewer-state";
import { reactorHash } from "@/lib/reactor";

const loadPlace = cache(async (rawId: string) => {
  const id = z.uuid().safeParse(rawId);
  return id.success ? getPlaceDetail(id.data) : null;
});

const DESCRIPTION_CHARS = 160;
const heading = "mt-8 mb-3 text-lg font-semibold tracking-[-0.005em]";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const place = await loadPlace((await params).id);
  if (place?.status !== "active") return {};
  const [t, tPlace] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("place"),
  ]);
  const title = t("title", { name: place.name, area: place.area });
  const description =
    `${tPlace(`priceFull.${place.priceRange}`)}. ${place.description}`.slice(
      0,
      DESCRIPTION_CHARS,
    );
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: place.photos.slice(0, 1).map((p) => p.url),
    },
  };
}

export default async function PlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string; deleted?: string }>;
}) {
  const place = await loadPlace((await params).id);
  if (!place) notFound();
  const [t, tPlace, tCommunity, tStatus, format, { added, deleted }] =
    await Promise.all([
      getTranslations("placePage"),
      getTranslations("place"),
      getTranslations("community"),
      getTranslations("status"),
      getFormatter(),
      searchParams,
    ]);

  if (place.status === "flagged") {
    return (
      <StatusPage title={t("reviewTitle")} body={t("reviewBody")}>
        <a href="/" className={buttonStyles.primary}>
          {tStatus("backToMap")}
        </a>
      </StatusPage>
    );
  }

  const user = await getCurrentUser();
  const viewer = await getViewerState(
    place.id,
    user?.id ?? null,
    await reactorHash(user?.id ?? null),
    place.reviews.map((review) => review.id),
  );
  const signedIn = Boolean(user);
  const board = priceBoard(place.priceNotes);
  const priceLabel = tPlace(`priceFull.${place.priceRange}`);
  const meta = [tPlace(`category.${place.category}`), place.area].join(" · ");
  const addedBy = place.submitter
    ? t.rich("addedBy", {
        username: place.submitter.username,
        user: (chunks) => (
          <Link
            href={`/profile/${encodeURIComponent(place.submitter?.username ?? "")}`}
            className="underline underline-offset-[3px]"
          >
            {chunks}
          </Link>
        ),
      })
    : null;
  const mapsLink = `${DIRECTIONS_URL}&query=${place.lat},${place.lng}`;

  // Phones read it as one column in the order of the order-* classes; desktops split it into a left column and a sticky right one.
  return (
    <main
      id="main"
      className="relative mx-auto flex w-full max-w-[640px] flex-col pt-4 pb-16 lg:grid lg:max-w-[1120px] lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-12 lg:px-8 lg:pt-8"
    >
      {added !== undefined && <FlashToast text={t("added")} param="added" />}
      {deleted !== undefined && (
        <FlashToast text={tCommunity("reviewDeleted")} param="deleted" />
      )}
      <div className="contents lg:block">
        {place.photos.length > 0 && (
          <div className="order-1">
            <PhotoStrip photos={place.photos} name={place.name} />
          </div>
        )}
        <div className="order-2 px-4 pt-5 lg:px-0">
          <h1 className="font-display text-display-sm font-bold text-balance lg:text-display">
            {place.name}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {meta}
            {addedBy && <> · {addedBy}</>}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <PriceTag range={place.priceRange} label={priceLabel} />
            <Rating rating={place.rating} reviewCount={place.reviewCount} />
          </div>
        </div>
        <section aria-labelledby="price" className="order-4 px-4 lg:px-0">
          <h2 id="price" className={heading}>
            {t("price")}
          </h2>
          {board.length > 0 ? (
            <>
              <PriceBoardRows rows={board} />
              <p className="mt-2 text-sm text-muted">
                {t("pricesAsOf", {
                  date: format.dateTime(place.createdAt, {
                    dateStyle: "medium",
                  }),
                })}
              </p>
            </>
          ) : (
            <p className="text-base text-muted">{t("noPrices")}</p>
          )}
        </section>
        <section aria-labelledby="about" className="order-5 px-4 lg:px-0">
          <h2 id="about" className={heading}>
            {t("about")}
          </h2>
          <p className="max-w-[65ch] text-base whitespace-pre-line">
            {place.description}
          </p>
        </section>
        <section aria-labelledby="reviews" className="order-8 px-4 lg:px-0">
          <h2 id="reviews" className={heading}>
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
        <div className="order-9 px-4 pt-8 lg:px-0">
          <ReportButton
            target={{ targetType: "place", targetId: place.id }}
            label={tCommunity("reportPlace")}
          />
        </div>
      </div>

      <aside className="contents lg:sticky lg:top-8 lg:mt-4 lg:block lg:self-start">
        <div className="order-3 flex flex-col gap-2 px-4 pt-5 lg:px-0 lg:pt-0">
          {viewer.ownReviewIds.length === 0 && (
            <ReviewButton
              placeId={place.id}
              signedIn={signedIn}
              className={buttonStyles.primary}
            />
          )}
          <PlaceActions place={place} />
          <ReactionsBar
            placeId={place.id}
            counts={place.reactions}
            mine={viewer.reactions}
          />
        </div>
        <section aria-labelledby="location" className="order-6 px-4 lg:px-0">
          <h2 id="location" className={`${heading} lg:mt-8`}>
            {t("location")}
          </h2>
          <MiniMap
            lat={place.lat}
            lng={place.lng}
            priceRange={place.priceRange}
            label={tPlace(`priceShort.${place.priceRange}`)}
            tileUrl={env.NEXT_PUBLIC_MAP_TILE_URL}
            attribution={env.NEXT_PUBLIC_MAP_ATTRIBUTION}
            className="h-40 lg:h-[200px]"
          />
          <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            {place.area}
            <a
              href={mapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-text underline underline-offset-[3px]"
            >
              {t("openInMaps")}
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          </p>
        </section>
        <section aria-labelledby="tags" className="order-7 px-4 lg:px-0">
          <h2 id="tags" className={heading}>
            {t("tags")}
          </h2>
          <TagSection
            placeId={place.id}
            counts={place.tags}
            mine={viewer.tags}
            signedIn={signedIn}
          />
        </section>
      </aside>
    </main>
  );
}
