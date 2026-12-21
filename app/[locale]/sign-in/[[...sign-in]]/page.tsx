import { SignIn } from "@clerk/nextjs";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthCard, AuthLayout } from "@/components/auth-layout";
import { clerkAppearance } from "@/components/clerk-appearance";
import { DemoSignIn } from "@/components/demo-sign-in";
import { SignInHelp } from "@/components/sign-in-help";
import { TrackOnMount } from "@/components/track-on-mount";
import { authMode } from "@/lib/env";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_url?: string | string[] }>;
}) {
  const [{ redirect_url }, t, locale] = await Promise.all([
    searchParams,
    getTranslations("signIn"),
    getLocale(),
  ]);
  return (
    <AuthLayout headline={t("headline")} pitch={t("pitch")}>
      <TrackOnMount event="sign_in_viewed" />
      {authMode === "clerk" ? (
        <SignIn
          path={`/${locale}/sign-in`}
          signUpUrl={`/${locale}/sign-up`}
          appearance={clerkAppearance}
        />
      ) : (
        <AuthCard>
          {authMode === "demo" ? (
            <DemoSignIn
              redirectTo={typeof redirect_url === "string" ? redirect_url : "/"}
            />
          ) : (
            <h2 className="text-lg font-semibold">{t("offTitle")}</h2>
          )}
          <SignInHelp showDemoMode={authMode === "off"} />
        </AuthCard>
      )}
    </AuthLayout>
  );
}
