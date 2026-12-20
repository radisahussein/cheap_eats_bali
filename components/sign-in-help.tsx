import { ChevronDown } from "lucide-react";
import { getTranslations } from "next-intl/server";

/** Names the env keys that switch on real sign-in. */
export async function SignInHelp({ showDemoMode }: { showDemoMode: boolean }) {
  const t = await getTranslations("signIn");
  return (
    <details className="group mt-5 text-sm text-muted">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-medium text-text [&::-webkit-details-marker]:hidden">
        {t("forDevelopers")}
        <ChevronDown
          aria-hidden="true"
          className="size-4 text-muted transition-transform duration-(--dur-fast) group-open:rotate-180"
        />
      </summary>
      <p>{t("clerkKeys")}</p>
      {showDemoMode && <p className="mt-2">{t("demoModeKey")}</p>}
    </details>
  );
}
