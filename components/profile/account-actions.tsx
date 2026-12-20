"use client";

import { SignOutButton, useClerk } from "@clerk/nextjs";
import { LogOut, Settings } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/styles";
import { demoSignOut } from "@/lib/actions/auth";

const textButton =
  "inline-flex h-12 items-center gap-2 px-2 text-base font-semibold text-brand-text hover:underline lg:h-11 [&_svg]:size-5";

function ManageAccount() {
  const { openUserProfile } = useClerk();
  const t = useTranslations("profile");
  return (
    <button
      type="button"
      onClick={() => openUserProfile()}
      className={buttonStyles.secondary}
    >
      <Settings aria-hidden="true" />
      {t("manageAccount")}
    </button>
  );
}

/** Account buttons on your own profile; Clerk's account screen exists only when Clerk is configured. */
export function AccountActions({ via }: { via: "clerk" | "demo" }) {
  const t = useTranslations("nav");
  const label = (
    <>
      <LogOut aria-hidden="true" />
      {t("signOut")}
    </>
  );
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {via === "clerk" ? (
        <>
          <ManageAccount />
          <SignOutButton redirectUrl="/">
            <button type="button" className={textButton}>
              {label}
            </button>
          </SignOutButton>
        </>
      ) : (
        <form action={demoSignOut}>
          <button type="submit" className={textButton}>
            {label}
          </button>
        </form>
      )}
    </div>
  );
}
