import { clerkMiddleware } from "@clerk/nextjs/server";
import { type NextRequest, NextResponse } from "next/server";
import { protectMutation } from "@/lib/arcjet";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import { authMode } from "@/lib/env";

// A convenience redirect only: pages and server actions check the session
// themselves with requireUser() and requireAdmin().
const SIGNED_IN_ONLY = /^\/(submit|profile\/me|admin)(\/|$)/;

async function localProxy(req: NextRequest) {
  const blocked = await protectMutation(req);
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
        const blocked = await protectMutation(req);
        if (blocked) return blocked;
        if (SIGNED_IN_ONLY.test(req.nextUrl.pathname)) await auth.protect();
      },
      { signInUrl: "/sign-in", signUpUrl: "/sign-up" },
    )
  : localProxy;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
