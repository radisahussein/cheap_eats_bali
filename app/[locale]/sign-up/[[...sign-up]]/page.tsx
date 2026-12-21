import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthLayout } from "@/components/auth-layout";
import { clerkAppearance } from "@/components/clerk-appearance";
import { authMode } from "@/lib/env";

export default async function SignUpPage() {
  // Demo accounts already exist, and without Clerk there is nothing to sign up for.
  if (authMode !== "clerk") redirect(`/${await getLocale()}/sign-in`);
  const [t, locale] = await Promise.all([
    getTranslations("signIn"),
    getLocale(),
  ]);
  return (
    <AuthLayout headline={t("headline")} pitch={t("pitch")}>
      <SignUp
        path={`/${locale}/sign-up`}
        signInUrl={`/${locale}/sign-in`}
        appearance={clerkAppearance}
      />
    </AuthLayout>
  );
}
