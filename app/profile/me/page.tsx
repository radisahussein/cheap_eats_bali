import { notFound } from "next/navigation";
import { UserProfile } from "@/components/profile/user-profile";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries/profile";

export default async function MyProfilePage() {
  const user = await requireUser();
  const profile = await getProfile(user.username);
  if (!profile) notFound();
  return <UserProfile profile={profile} own />;
}
