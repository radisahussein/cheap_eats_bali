import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { DeleteReviewButton } from "@/components/place/delete-review";
import { ReviewCard } from "@/components/place/review-card";
import { Avatar } from "@/components/shell/avatar";
import { buttonStyles } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { authMode } from "@/lib/env";
import type { Profile } from "@/lib/queries/profile";
import { AccountActions } from "./account-actions";
import { ProfilePlaceRow } from "./profile-place-row";

function Empty({ text, action }: { text: string; action?: string }) {
  return (
    <div className="py-6">
      <p className="text-base text-muted">{text}</p>
      {action && (
        <Link href="/submit" className={`${buttonStyles.primary} mt-4`}>
          {action}
        </Link>
      )}
    </div>
  );
}

/** A profile page body: header, stats line, then the Places and Reviews tabs. `own` adds the account buttons and Delete on each review. */
export async function UserProfile({
  profile,
  own = false,
}: {
  profile: Profile;
  own?: boolean;
}) {
  const [t, format] = await Promise.all([
    getTranslations("profile"),
    getFormatter(),
  ]);
  const stats = [
    t("places", { count: profile.places.length }),
    t("reviews", { count: profile.reviews.length }),
    profile.averageGiven !== null &&
      t("averageGiven", {
        rating: format.number(profile.averageGiven, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      }),
  ]
    .filter(Boolean)
    .join(" · ");
  const who = { username: profile.username };

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 pb-16 lg:max-w-[720px] lg:px-8"
    >
      <header className="flex items-center gap-4">
        <Avatar
          large
          username={profile.username}
          avatarUrl={profile.avatarUrl}
        />
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-[-0.005em]">
            @{profile.username}
          </h1>
          <p className="text-sm text-muted">
            {t("joined", {
              date: format.dateTime(profile.createdAt, {
                month: "short",
                year: "numeric",
              }),
            })}
          </p>
        </div>
      </header>
      <p className="mt-4 text-base tabular">{stats}</p>
      {own && <AccountActions via={authMode === "clerk" ? "clerk" : "demo"} />}
      <div className="mt-6">
        <Tabs
          tabs={[
            {
              id: "places",
              label: t("placesTab"),
              count: profile.places.length,
              content: profile.places.length ? (
                <ul>
                  {profile.places.map((place) => (
                    <ProfilePlaceRow key={place.id} place={place} />
                  ))}
                </ul>
              ) : (
                <Empty
                  text={own ? t("ownNoPlaces") : t("otherNoPlaces", who)}
                  action={own ? t("addPlace") : undefined}
                />
              ),
            },
            {
              id: "reviews",
              label: t("reviewsTab"),
              count: profile.reviews.length,
              content: profile.reviews.length ? (
                <ul>
                  {profile.reviews.map((review) => (
                    <ReviewCard key={review.id} review={review}>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
                        <Link
                          href={`/places/${review.place.id}`}
                          className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-text underline underline-offset-[3px]"
                        >
                          {t("reviewOf", { name: review.place.name })}
                        </Link>
                        {own && <DeleteReviewButton reviewId={review.id} />}
                      </div>
                    </ReviewCard>
                  ))}
                </ul>
              ) : (
                <Empty
                  text={own ? t("ownNoReviews") : t("otherNoReviews", who)}
                />
              ),
            },
          ]}
        />
      </div>
    </main>
  );
}
