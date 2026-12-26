import { getFormatter, getTranslations } from "next-intl/server";
import { DeleteReviewButton } from "@/components/place/delete-review";
import { ReviewCard } from "@/components/place/review-card";
import { Avatar } from "@/components/shell/avatar";
import { buttonStyles } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { authMode } from "@/lib/env";
import type { Profile } from "@/lib/queries/profile";
import { AccountActions } from "./account-actions";
import { ProfilePlaceRow } from "./profile-place-row";

function Empty({
  text,
  action,
}: {
  text: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="py-6">
      <p className="text-base text-muted">{text}</p>
      {action && (
        <Link href={action.href} className={`${buttonStyles.primary} mt-4`}>
          {action.label}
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
  const t = await getTranslations("profile");
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 pb-16 lg:max-w-[720px] lg:px-8"
    >
      <ProfileHeader profile={profile} />
      {own && <AccountActions via={authMode === "clerk" ? "clerk" : "demo"} />}
      <div className="mt-6">
        <Tabs
          tabs={[
            {
              id: "places",
              label: t("placesTab"),
              count: profile.places.length,
              content: <PlacesTab profile={profile} own={own} />,
            },
            {
              id: "reviews",
              label: t("reviewsTab"),
              count: profile.reviews.length,
              content: <ReviewsTab profile={profile} own={own} />,
            },
          ]}
        />
      </div>
    </main>
  );
}

async function ProfileHeader({ profile }: { profile: Profile }) {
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
  return (
    <>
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
    </>
  );
}

async function PlacesTab({ profile, own }: { profile: Profile; own: boolean }) {
  const t = await getTranslations("profile");
  if (profile.places.length === 0)
    return (
      <Empty
        text={
          own
            ? t("ownNoPlaces")
            : t("otherNoPlaces", { username: profile.username })
        }
        action={own ? { label: t("addPlace"), href: "/submit" } : undefined}
      />
    );
  return (
    <ul>
      {profile.places.map((place) => (
        <ProfilePlaceRow key={place.id} place={place} />
      ))}
    </ul>
  );
}

async function ReviewsTab({
  profile,
  own,
}: {
  profile: Profile;
  own: boolean;
}) {
  const t = await getTranslations("profile");
  if (profile.reviews.length === 0)
    return (
      <Empty
        text={
          own
            ? t("ownNoReviews")
            : t("otherNoReviews", { username: profile.username })
        }
        action={own ? { label: t("findPlace"), href: "/map" } : undefined}
      />
    );
  return (
    <ul>
      {profile.reviews.map((review) => (
        <ReviewCard key={review.id} review={review} place={review.place}>
          {own && (
            <div className="mt-2 flex justify-end">
              <DeleteReviewButton reviewId={review.id} />
            </div>
          )}
        </ReviewCard>
      ))}
    </ul>
  );
}
