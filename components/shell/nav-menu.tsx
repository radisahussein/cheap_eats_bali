"use client";

import { SignOutButton } from "@clerk/nextjs";
import {
  BookOpen,
  House,
  Info,
  Languages,
  Lock,
  LogOut,
  type LucideIcon,
  Map as MapIcon,
  MapPin,
  MapPinPlus,
  Menu,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { usePopover } from "@/components/ui/use-popover";
import { Link, usePathname } from "@/i18n/navigation";
import { demoSignOut } from "@/lib/actions/auth";
import { areaSlug } from "@/lib/areas";
import { AREAS } from "@/lib/constants";
import { Avatar } from "./avatar";
import { LanguageSwitch } from "./language-switch";

export interface MenuUser {
  username: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

const row =
  "flex h-12 w-full items-center gap-3 px-4 text-base font-medium text-text hover:bg-bg [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted";

function NavLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  const current = usePathname() === href;
  return (
    <li>
      <Link
        href={href}
        // A signed-out prefetch of /submit caches its redirect to sign-in, which the browser then reuses after sign-in.
        prefetch={href === "/submit" ? false : undefined}
        aria-current={current ? "page" : undefined}
        className={`${row} ${current ? "bg-brand-tint" : ""}`}
      >
        <Icon aria-hidden="true" />
        {label}
      </Link>
    </li>
  );
}

/** One link per area page, folded away until asked for; it is also how the home page reaches them. */
function AreaLinks() {
  const t = useTranslations("nav");
  return (
    <li>
      <details>
        <summary className={`${row} cursor-pointer list-none`}>
          <MapPin aria-hidden="true" />
          {t("areas")}
        </summary>
        <ul className="max-h-56 overflow-y-auto">
          {AREAS.map((area) => (
            <li key={area}>
              <Link
                href={`/areas/${areaSlug(area)}`}
                className="flex h-11 items-center pr-4 pl-12 text-base text-text hover:bg-bg"
              >
                {area}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

function SignOutRow({ via }: { via: "clerk" | "demo" }) {
  const t = useTranslations("nav");
  const button = (
    <button type={via === "demo" ? "submit" : "button"} className={row}>
      <LogOut aria-hidden="true" />
      {t("signOut")}
    </button>
  );
  return (
    <li className="border-t border-line">
      {via === "clerk" ? (
        <SignOutButton redirectUrl="/">{button}</SignOutButton>
      ) : (
        <form action={demoSignOut}>{button}</form>
      )}
    </li>
  );
}

/** Where the menu leads: the map, adding a place, the account, the language, and signing out. */
function MenuRows({
  user,
  signOutVia,
}: {
  user: MenuUser | null;
  signOutVia: "clerk" | "demo";
}) {
  const t = useTranslations("nav");
  return (
    <ul>
      <NavLink href="/" icon={House} label={t("home")} />
      <NavLink href="/map" icon={MapIcon} label={t("map")} />
      <NavLink href="/submit" icon={MapPinPlus} label={t("addPlace")} />
      <AreaLinks />
      {user ? (
        <NavLink href="/profile/me" icon={UserRound} label={t("profile")} />
      ) : (
        <NavLink href="/sign-in" icon={UserRound} label={t("signIn")} />
      )}
      {user?.isAdmin && (
        <NavLink href="/admin" icon={ShieldCheck} label={t("admin")} />
      )}
      <li className="flex h-14 items-center gap-3 px-4 text-base font-medium">
        <Languages aria-hidden="true" className="size-5 text-muted" />
        <span className="flex-1">{t("language")}</span>
        <LanguageSwitch tone="surface" />
      </li>
      <NavLink href="/map?intro" icon={Info} label={t("about")} />
      <NavLink href="/about" icon={BookOpen} label={t("aboutPage")} />
      <NavLink href="/privacy" icon={Lock} label={t("privacy")} />
      {user && <SignOutRow via={signOutVia} />}
    </ul>
  );
}

interface NavMenuProps {
  user: MenuUser | null;
  signOutVia: "clerk" | "demo";
  className?: string;
}

/** The menu behind the avatar (or the Menu button on phones). */
export function NavMenu({ user, signOutVia, className = "" }: NavMenuProps) {
  const t = useTranslations("nav");
  const menu = usePopover();
  const panelId = useId();

  return (
    <div ref={menu.wrapper} className={`lg:relative ${className}`}>
      <button
        ref={menu.trigger}
        type="button"
        disabled={!menu.ready}
        aria-expanded={menu.open}
        aria-controls={panelId}
        aria-label={
          user ? t("accountMenu", { username: user.username }) : t("menu")
        }
        onClick={menu.toggle}
        className="pressable flex size-11 items-center justify-center rounded-full text-on-band hover:bg-band-hover"
      >
        {user ? (
          <Avatar username={user.username} avatarUrl={user.avatarUrl} />
        ) : (
          <Menu aria-hidden="true" className="size-6" />
        )}
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: only catches clicks on the links inside, which handle keys themselves. */}
      <nav
        id={panelId}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) menu.close();
        }}
        aria-label={t("menu")}
        inert={!menu.open}
        className={`absolute inset-x-0 top-full z-[1200] border-raised-border bg-surface-raised py-2 text-text shadow-2 ease-(--ease-out) max-lg:rounded-b-lg max-lg:border-b lg:top-[calc(100%+8px)] lg:right-0 lg:left-auto lg:w-[280px] lg:rounded-lg lg:border ${
          menu.open
            ? "visible translate-y-0 opacity-100 duration-(--dur-base)"
            : "invisible -translate-y-2 opacity-0 duration-(--dur-fast)"
        } ${menu.instant ? "transition-none" : "transition-[opacity,translate,visibility]"} motion-reduce:translate-y-0 motion-reduce:duration-(--dur-fast)`}
      >
        <MenuRows user={user} signOutVia={signOutVia} />
      </nav>
    </div>
  );
}
