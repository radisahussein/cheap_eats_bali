import { clerkMiddleware } from "@clerk/nextjs/server";
import { type NextRequest, NextResponse } from "next/server";
import { protectMutation } from "@/lib/arcjet";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import { authMode } from "@/lib/env";

// A convenience redirect only: pages and server actions check the session
// themselves with requireUser() and requireAdmin().
const SIGNED_IN_ONLY = /^\/(submit|profile\/me|admin)(\/|$)/;

/**
 * A path that does not decode, such as one cut off inside a character (%E0%A4%A), names no page, but Next answers it
 * with a bare 500. Rewriting it to a path no route matches shows the not-found page with its 404 instead.
 */
function notFoundIfUndecodable(req: NextRequest) {
  try {
    decodeURIComponent(req.nextUrl.pathname);
  } catch {
    return NextResponse.rewrite(new URL("/404", req.url));
  }
}

async function localProxy(req: NextRequest) {
  const blocked = notFoundIfUndecodable(req) ?? (await protectMutation(req));
  if (blocked) return blocked;
  if (
    SIGNED_IN_ONLY.test(req.nextUrl.pathname) &&
    !req.cookies.has(DEMO_USER_COOKIE)
  ) {
    const signIn = new URL("/sign-in", req.url);
    signIn.searchParams.set(
      "redirect_url",
      req.nextUrl.pathname + req.nextUrl.search,
    );
    return NextResponse.redirect(signIn);
  }
}

// clerkMiddleware is only created when Clerk is configured, so a copy
// without keys never starts Clerk's keyless mode.
export default authMode === "clerk"
  ? clerkMiddleware(
      async (auth, req) => {
        const blocked =
          notFoundIfUndecodable(req) ?? (await protectMutation(req));
        if (blocked) return blocked;
        if (SIGNED_IN_ONLY.test(req.nextUrl.pathname)) await auth.protect();
      },
      { signInUrl: "/sign-in", signUpUrl: "/sign-up" },
    )
  : localProxy;

export const config = {
  // Only Next.js's own files are skipped. Skipping paths by file extension would also skip a server action posted
  // to /places/<id>.css, which the place page still answers, and with it Arcjet.
  matcher: ["/((?!_next/).*)"],
};
