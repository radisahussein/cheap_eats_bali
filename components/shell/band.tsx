import { Info, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { authMode, loadsSampleData } from "@/lib/env";
import { BandStart } from "./band-start";
import { LanguageSwitch } from "./language-switch";
import { NavMenu } from "./nav-menu";

/** The tarp-blue top band shown on every page. */
export async function Band() {
  const [user, t, tShell] = await Promise.all([
    getCurrentUser(),
    getTranslations("nav"),
    getTranslations("shell"),
  ]);
  const signOutVia = authMode === "clerk" ? "clerk" : "demo";
  const menuUser = user && {
    username: user.username,
    avatarUrl: user.avatarUrl,
    isAdmin: user.role === "admin",
  };

  return (
    <header className="band relative bg-band pt-[env(safe-area-inset-top)] text-on-band">
      <div className="flex h-14 items-center gap-2 pr-2 pl-4 lg:h-16 lg:gap-3 lg:px-8">
        <BandStart />
        <Link
          href="/about"
          className="flex h-11 items-center px-3 text-base font-semibold hover:underline max-lg:hidden"
        >
          {t("aboutPage")}
        </Link>
        <LanguageSwitch tone="band" className="max-lg:hidden" />
        <Link
          href="/submit"
          prefetch={false}
          className={`${buttonStyles.onBand} max-lg:hidden`}
        >
          <Plus aria-hidden="true" />
          {t("addPlace")}
        </Link>
        {!user && (
          <Link
            href="/sign-in"
            className="flex h-11 items-center px-3 text-base font-semibold hover:underline max-lg:hidden"
          >
            {t("signIn")}
          </Link>
        )}
        <NavMenu
          user={menuUser}
          signOutVia={signOutVia}
          className={user ? "" : "lg:hidden"}
        />
      </div>
      {loadsSampleData && (
        <p className="flex items-center gap-2 border-t border-on-band/15 px-4 py-1.5 text-sm text-on-band-muted lg:px-8">
          <Info aria-hidden="true" className="size-4 shrink-0" />
          {tShell("sampleData")}
        </p>
      )}
    </header>
  );
}
