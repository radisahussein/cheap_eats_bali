"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO_USER_COOKIE } from "../constants";
import { authMode, env } from "../env";
import { findDemoUser } from "../queries/users";

const demoSignInSchema = z.object({
  userId: z.uuid(),
  // Only paths on this site, so the form cannot send people elsewhere.
  redirectTo: z
    .string()
    .regex(/^\/(?![/\\])/)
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
