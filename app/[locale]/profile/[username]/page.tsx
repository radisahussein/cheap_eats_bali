import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { UserProfile } from "@/components/profile/user-profile";
import { getProfile } from "@/lib/queries/profile";

const loadProfile = cache(async (username: string) =>
  getProfile(decodeURIComponent(username)),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const profile = await loadProfile((await params).username);
  if (!profile) return {};
  return {
    title: (await getTranslations("profile"))("title", {
      username: profile.username,
    }),
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const profile = await loadProfile((await params).username);
  if (!profile) notFound();
  return <UserProfile profile={profile} />;
}
