import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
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
import { ReviewCard } from "@/components/place/review-card";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";
import { DIRECTIONS_URL } from "@/lib/constants";
import { env } from "@/lib/env";
import { groupTags } from "@/lib/place-tags";
import { priceBoard } from "@/lib/price-board";
import { getPlaceDetail } from "@/lib/queries/place-detail";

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
  searchParams: Promise<{ added?: string }>;
}) {
  const place = await loadPlace((await params).id);
  if (!place) notFound();
  const [t, tPlace, tStatus, format, { added }] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("place"),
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

  const board = priceBoard(place.priceNotes);
  const tagGroups = groupTags(place.tags);
  const priceLabel = tPlace(`priceFull.${place.priceRange}`);
  const meta = [
    tPlace(`category.${place.category}`),
    place.area,
    place.submitter && t("addedBy", { username: place.submitter.username }),
  ]
    .filter(Boolean)
    .join(" · ");
  const mapsLink = `${DIRECTIONS_URL}&query=${place.lat},${place.lng}`;

  // Phones read it as one column in the order of the order-* classes; desktops split it into a left column and a sticky right one.
  return (
    <main
      id="main"
      className="relative mx-auto flex w-full max-w-[640px] flex-col pt-4 pb-16 lg:grid lg:max-w-[1120px] lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-12 lg:px-8 lg:pt-8"
    >
      {added !== undefined && <FlashToast text={t("added")} />}
      <div className="contents lg:block">
        <div className="order-1">
          {place.photos.length > 0 ? (
            <PhotoStrip photos={place.photos} name={place.name} />
          ) : (
            <p className="mx-4 flex h-24 items-center justify-center rounded-lg bg-brand-tint px-4 text-center text-lg font-semibold text-brand-tint-text lg:mx-0 lg:h-40">
              {tPlace(`category.${place.category}`)}
              <span className="sr-only"> · {t("noPhotos")}</span>
            </p>
          )}
        </div>
        <div className="order-2 px-4 pt-5 lg:px-0">
          <h1 className="font-display text-display-sm font-bold text-balance lg:text-display">
            {place.name}
          </h1>
          <p className="mt-2 text-sm text-muted">{meta}</p>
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
          <div data-slot="review-form" />
          {place.reviews.length > 0 ? (
            <ul>
              {place.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </ul>
          ) : (
            <p className="text-base text-muted">{t("noReviews")}</p>
          )}
        </section>
        <div data-slot="report" className="order-9 px-4 pt-8 lg:px-0" />
      </div>

      <aside className="contents lg:sticky lg:top-8 lg:mt-4 lg:block lg:self-start">
        <div className="order-3 flex flex-col gap-2 px-4 pt-5 lg:px-0 lg:pt-0">
          <div data-slot="review-button" />
          <PlaceActions place={place} />
          <div data-slot="reactions" />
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
          {tagGroups.length > 0 ? (
            tagGroups.map(({ group, tags }) => (
              <div key={group} className="mb-3">
                <h3 className="mb-2 text-sm font-medium text-muted">
                  {tPlace(`tagGroup.${group}`)}
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {tags.map(({ tag, count }) => (
                    <li
                      key={tag}
                      className="flex h-7 items-center gap-1.5 rounded-full border border-line bg-bg px-3 text-sm"
                    >
                      {tPlace(`tag.${tag}`)}
                      <span className="text-muted tabular">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <p className="text-base text-muted">{t("noTags")}</p>
          )}
          <div data-slot="tag-editor" />
        </section>
      </aside>
    </main>
  );
}
