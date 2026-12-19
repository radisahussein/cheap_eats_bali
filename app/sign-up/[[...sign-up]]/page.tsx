import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthLayout } from "@/components/auth-layout";
import { clerkAppearance } from "@/components/clerk-appearance";
import { authMode } from "@/lib/env";

export default async function SignUpPage() {
  // Demo accounts already exist, and without Clerk there is nothing to sign up for.
  if (authMode !== "clerk") redirect("/sign-in");
  const t = await getTranslations("signIn");
  return (
    <AuthLayout headline={t("headline")} pitch={t("pitch")}>
      <SignUp
        path="/sign-up"
        signInUrl="/sign-in"
        appearance={clerkAppearance}
      />
    </AuthLayout>
  );
}
