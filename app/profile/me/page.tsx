import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FlashToast } from "@/components/place/flash-toast";
import { UserProfile } from "@/components/profile/user-profile";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries/profile";

export default async function MyProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const user = await requireUser();
  const [profile, t, { deleted }] = await Promise.all([
    getProfile(user.username, { own: true }),
    getTranslations("community"),
    searchParams,
  ]);
  if (!profile) notFound();
  return (
    <>
      {deleted !== undefined && (
        <FlashToast key={deleted} text={t("reviewDeleted")} param="deleted" />
      )}
      <UserProfile profile={profile} own />
    </>
  );
}
