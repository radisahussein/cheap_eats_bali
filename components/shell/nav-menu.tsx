"use client";

import { SignOutButton } from "@clerk/nextjs";
import {
  Info,
  Languages,
  LogOut,
  type LucideIcon,
  Map as MapIcon,
  MapPinPlus,
  Menu,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { type MouseEvent, useEffect, useId, useRef, useState } from "react";
import { demoSignOut } from "@/lib/actions/auth";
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
        aria-current={current ? "page" : undefined}
        className={`${row} ${current ? "bg-brand-tint" : ""}`}
      >
        <Icon aria-hidden="true" />
        {label}
      </Link>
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

/**
 * The menu behind the avatar (or the Menu button on phones): a disclosure, not an ARIA menu.
 * Escape closes it and returns focus to the button.
 */
export function NavMenu({
  user,
  signOutVia,
  className = "",
}: {
  user: MenuUser | null;
  signOutVia: "clerk" | "demo";
  className?: string;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  // Keyboard-initiated opening and closing are never animated.
  const [instant, setInstant] = useState(false);
  const panelId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setInstant(true);
      setOpen(false);
      trigger.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) {
        setInstant(false);
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  function toggle(event: MouseEvent) {
    // detail is 0 when Enter or Space pressed the button.
    setInstant(event.detail === 0);
    setOpen((value) => !value);
  }

  return (
    <div ref={wrapper} className={`lg:relative ${className}`}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          user ? t("accountMenu", { username: user.username }) : t("menu")
        }
        onClick={toggle}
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
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
        aria-label={t("menu")}
        inert={!open}
        className={`absolute inset-x-0 top-full z-[1200] border-raised-border bg-surface-raised py-2 text-text shadow-2 ease-(--ease-out) max-lg:rounded-b-lg max-lg:border-b lg:top-[calc(100%+8px)] lg:right-0 lg:left-auto lg:w-[280px] lg:rounded-lg lg:border ${
          open
            ? "visible translate-y-0 opacity-100 duration-(--dur-base)"
            : "invisible -translate-y-2 opacity-0 duration-(--dur-fast)"
        } ${instant ? "transition-none" : "transition-[opacity,translate,visibility]"} motion-reduce:translate-y-0 motion-reduce:duration-(--dur-fast)`}
      >
        <ul>
          <NavLink href="/" icon={MapIcon} label={t("map")} />
          <NavLink href="/submit" icon={MapPinPlus} label={t("addPlace")} />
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
          <NavLink href="/?intro" icon={Info} label={t("about")} />
          {user && <SignOutRow via={signOutVia} />}
        </ul>
      </nav>
    </div>
  );
}
