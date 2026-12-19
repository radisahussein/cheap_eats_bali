import { getTranslations } from "next-intl/server";

/** Names the env keys that switch on real sign-in. */
export async function SignInHelp({ showDemoMode }: { showDemoMode: boolean }) {
  const t = await getTranslations("signIn");
  return (
    <details className="mt-5 text-sm text-muted">
      <summary className="cursor-pointer font-medium text-text">
        {t("forDevelopers")}
      </summary>
      <p className="mt-2">{t("clerkKeys")}</p>
      {showDemoMode && <p className="mt-2">{t("demoModeKey")}</p>}
    </details>
  );
}
