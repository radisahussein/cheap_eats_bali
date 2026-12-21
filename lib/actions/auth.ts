"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO_USER_COOKIE } from "../constants";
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

export async function demoSignIn(formData: FormData) {
  const input = demoSignInSchema.safeParse({
    userId: formData.get("userId"),
    redirectTo: formData.get("redirectTo"),
  });
  if (authMode !== "demo" || !input.success) redirect("/sign-in");
  const user = await findDemoUser(input.data.userId);
  if (!user) redirect("/sign-in");
  (await cookies()).set(DEMO_USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(input.data.redirectTo);
}

export async function demoSignOut() {
  (await cookies()).delete(DEMO_USER_COOKIE);
  redirect("/");
}
