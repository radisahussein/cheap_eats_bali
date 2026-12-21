"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { DEMO_USER_COOKIE, LOCALES } from "../constants";
import { authMode, env } from "../env";
import { findDemoUser } from "../queries/users";

// Any host works: it only tells a path on this site from an address that leaves it.
const SITE = "https://site.invalid";

const demoSignInSchema = z.object({
  userId: z.uuid(),
  // Read the way a browser reads it, which drops tabs and line breaks, so only paths on this site get through.
  redirectTo: z
    .string()
    .transform((path) => {
      const url = URL.parse(path, SITE);
      // Dot segments can leave "//host" at the front, which a browser reads as another site.
      return url?.origin === SITE && !url.pathname.startsWith("//")
        ? url.pathname + url.search + url.hash
        : "/";
    })
    .catch("/"),
});

/** A path to come back to may already carry a language prefix (the proxy writes it that way); one without gets the visitor's. */
function withLocale(path: string, locale: string) {
  const prefixed = LOCALES.some((code) =>
    new RegExp(`^/${code}(?![^/?#])`).test(path),
  );
  if (prefixed) return path;
  // The home page is /en, not /en/, with or without a query.
  return /^\/(?![^?#])/.test(path)
    ? `/${locale}${path.slice(1)}`
    : `/${locale}${path}`;
}

export async function demoSignIn(formData: FormData) {
  const input = demoSignInSchema.safeParse({
    userId: formData.get("userId"),
    redirectTo: formData.get("redirectTo"),
  });
  const locale = await getLocale();
  if (authMode !== "demo" || !input.success) {
    redirect(`/${locale}/sign-in`);
  }
  const user = await findDemoUser(input.data.userId);
  if (!user) {
    redirect(`/${locale}/sign-in`);
  }
  (await cookies()).set(DEMO_USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(withLocale(input.data.redirectTo, locale));
}

export async function demoSignOut() {
  (await cookies()).delete(DEMO_USER_COOKIE);
  redirect(`/${await getLocale()}`);
}
