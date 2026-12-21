import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { z } from "zod";
import { FlashToast } from "@/components/place/flash-toast";
import { PhotoStrip } from "@/components/place/photo-strip";
import { PlaceActions } from "@/components/place/place-actions";
import {
  LocationSection,
  MapLink,
  PlaceTitle,
  PriceSection,
  ReviewsSection,
  sectionHeading,
} from "@/components/place/place-sections";
import { ReactionsBar } from "@/components/place/reactions-bar";
import { ReportButton } from "@/components/place/report";
import { ReviewButton } from "@/components/place/review-form";
import { TagSection } from "@/components/place/tag-section";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";
import { getCurrentUser } from "@/lib/auth";
import { getPlaceDetail, type PlaceDetail } from "@/lib/queries/place-detail";
import { getViewerState, type ViewerState } from "@/lib/queries/viewer-state";
import { reactorHash } from "@/lib/reactor";

const loadPlace = cache(async (rawId: string) => {
  const id = z.uuid().safeParse(rawId);
  return id.success ? getPlaceDetail(id.data) : null;
});

const DESCRIPTION_CHARS = 160;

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
  if (place.status === "flagged") return <PlaceUnderReview />;
  const [t, tCommunity, user, { added, deleted }] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("community"),
    getCurrentUser(),
    searchParams,
  ]);
  const viewer = await getViewerState(
    place.id,
    user?.id ?? null,
    await reactorHash(user?.id ?? null),
    place.reviews.map((review) => review.id),
  );
  const view = { place, viewer, signedIn: Boolean(user) };

  // Phones read both columns as one, in the order of the order-* classes: price list first, then what to do.
  return (
    <main
      id="main"
      className="relative mx-auto flex w-full max-w-[640px] flex-col pt-4 pb-16 lg:grid lg:max-w-[1120px] lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-12 lg:px-8 lg:pt-8"
    >
      {added !== undefined && <FlashToast text={t("added")} param="added" />}
      {deleted !== undefined && (
        <FlashToast
          key={deleted}
          text={tCommunity("reviewDeleted")}
          param="deleted"
        />
      )}
      <PlaceStory {...view} />
      <PlaceAside {...view} />
    </main>
  );
}

interface PlaceView {
  place: PlaceDetail;
  viewer: ViewerState;
  signedIn: boolean;
}

/** The left column on desktops: what the place is, what it costs and what people said. */
async function PlaceStory({ place, viewer, signedIn }: PlaceView) {
  const [t, tCommunity] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("community"),
  ]);
  return (
    <div className="contents lg:block">
      <MapLink placeId={place.id} className="px-4 lg:hidden" />
      {place.photos.length > 0 && (
        <div className="order-1">
          <PhotoStrip photos={place.photos} name={place.name} />
        </div>
      )}
      <PlaceTitle place={place} className="order-2 px-4 pt-5 lg:px-0" />
      <PriceSection place={place} className="order-3 px-4 lg:px-0" />
      <section aria-labelledby="about" className="order-6 px-4 lg:px-0">
        <h2 id="about" className={sectionHeading}>
          {t("about")}
        </h2>
        <p className="max-w-[65ch] text-base whitespace-pre-line">
          {place.description}
        </p>
      </section>
      <ReviewsSection
        place={place}
        viewer={viewer}
        signedIn={signedIn}
        className="order-9 px-4 lg:px-0"
      />
      <div className="order-10 px-4 pt-8 lg:px-0">
        <ReportButton
          target={{ targetType: "place", targetId: place.id }}
          label={tCommunity("reportPlace")}
        />
      </div>
    </div>
  );
}

/** The sticky right column on desktops: what a visitor can do here, and where it is. */
async function PlaceAside({ place, viewer, signedIn }: PlaceView) {
  const t = await getTranslations("placePage");
  return (
    <aside className="contents lg:sticky lg:top-8 lg:mt-4 lg:block lg:self-start">
      <div className="order-4 flex flex-col gap-2 px-4 pt-6 lg:px-0 lg:pt-0">
        {viewer.ownReviewIds.length === 0 && (
          <ReviewButton
            placeId={place.id}
            signedIn={signedIn}
            className={buttonStyles.primary}
          />
        )}
        <PlaceActions place={place} />
      </div>
      <div className="order-5 px-4 pt-2 lg:px-0">
        <ReactionsBar
          placeId={place.id}
          counts={place.reactions}
          mine={viewer.reactions}
        />
      </div>
      <LocationSection place={place} className="order-7 px-4 lg:px-0" />
      <section aria-labelledby="tags" className="order-8 px-4 lg:px-0">
        <h2 id="tags" className={sectionHeading}>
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
  );
}

async function PlaceUnderReview() {
  const [t, tStatus] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("status"),
  ]);
  return (
    <StatusPage title={t("reviewTitle")} body={t("reviewBody")}>
      <a href="/" className={buttonStyles.primary}>
        {tStatus("backToMap")}
      </a>
    </StatusPage>
  );
}
