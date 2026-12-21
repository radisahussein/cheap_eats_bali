import { clerkMiddleware } from "@clerk/nextjs/server";
import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { protectMutation } from "@/lib/arcjet";
import { DEFAULT_LOCALE, DEMO_USER_COOKIE, LOCALES } from "@/lib/constants";
import { authMode } from "@/lib/env";

const intl = createIntlMiddleware(routing);

// A convenience redirect only: pages and server actions check the session
// themselves with requireUser() and requireAdmin().
const SIGNED_IN_ONLY = new RegExp(
  `^/(${LOCALES.join("|")})/(submit|profile/me|admin)(/|$)`,
);

// Files and endpoints that have one address in every language.
const UNPREFIXED = /^\/(api\/|sitemap\.xml$|robots\.txt$|icon\.svg$)/;

/** Sends every other address to its /en or /id version, following the browser's language for a bare one. */
function localize(req: NextRequest) {
  return UNPREFIXED.test(req.nextUrl.pathname) ? undefined : intl(req);
}

/** The language an address is in; an address without one is on its way to a redirect and gets the default. */
function localeOf(pathname: string) {
  return (
    LOCALES.find((code) => pathname.startsWith(`/${code}/`)) ?? DEFAULT_LOCALE
  );
}

/**
 * A path that does not decode, such as one cut off inside a character (%E0%A4%A), names no page, but Next answers it
 * with a bare 500. It is sent to a short address that decodes, which shows the not-found page with its 404. A rewrite
 * would not do: the page-less catch-all under /en and /id still decodes the original address and fails.
 */
function notFoundIfUndecodable(req: NextRequest) {
  try {
    decodeURIComponent(req.nextUrl.pathname);
  } catch {
    const locale = LOCALES.find((code) =>
      req.nextUrl.pathname.startsWith(`/${code}/`),
    );
    return NextResponse.redirect(
      new URL(locale ? `/${locale}/404` : "/404", req.url),
    );
  }
}

/** Sends a signed-out visitor to sign in in their language, and back to the page they asked for afterwards. */
function signInRedirect(req: NextRequest) {
  const signIn = new URL(`/${localeOf(req.nextUrl.pathname)}/sign-in`, req.url);
  signIn.searchParams.set(
    "redirect_url",
    req.nextUrl.pathname + req.nextUrl.search,
  );
  return NextResponse.redirect(signIn);
}

async function localProxy(req: NextRequest) {
  const blocked = notFoundIfUndecodable(req) ?? (await protectMutation(req));
  if (blocked) return blocked;
  if (
    SIGNED_IN_ONLY.test(req.nextUrl.pathname) &&
    !req.cookies.has(DEMO_USER_COOKIE)
  ) {
    return signInRedirect(req);
  }
  return localize(req);
}

// clerkMiddleware is only created when Clerk is configured, so a copy
// without keys never starts Clerk's keyless mode.
export default authMode === "clerk"
  ? clerkMiddleware(
      async (auth, req) => {
        const blocked =
          notFoundIfUndecodable(req) ?? (await protectMutation(req));
        if (blocked) return blocked;
        if (
          SIGNED_IN_ONLY.test(req.nextUrl.pathname) &&
          !(await auth()).userId
        ) {
          return signInRedirect(req);
        }
        return localize(req);
      },
      {
        signInUrl: `/${DEFAULT_LOCALE}/sign-in`,
        signUpUrl: `/${DEFAULT_LOCALE}/sign-up`,
      },
    )
  : localProxy;

export const config = {
  // Only Next.js's own files are skipped. Skipping paths by file extension would also skip a server action posted
  // to /places/<id>.css, which the place page still answers, and with it Arcjet.
  matcher: ["/((?!_next/).*)"],
};
