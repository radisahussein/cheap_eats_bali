import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { z } from "zod";
import { DEMO_USER_COOKIE } from "./constants";
import { authMode } from "./env";
import {
  type AppUser,
  findDemoUser,
  findUserByClerkId,
  upsertClerkUser,
} from "./queries/users";

async function clerkUser(): Promise<AppUser | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const saved = await findUserByClerkId(userId);
  if (saved) return saved;
  // The Clerk webhook may be late or not registered, so the first visit
  // creates the row from the session instead of treating the person as signed out.
  const account = await currentUser();
  if (!account) return null;
  return upsertClerkUser({
    clerkId: account.id,
    username: account.username,
    avatarUrl: account.imageUrl,
  });
}

async function demoUser(): Promise<AppUser | null> {
  const id = z.uuid().safeParse((await cookies()).get(DEMO_USER_COOKIE)?.value);
  return id.success ? findDemoUser(id.data) : null;
}

/** The signed-in person: from Clerk when it is configured, from the demo sign-in otherwise, or null. */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  if (authMode === "clerk") return clerkUser();
  if (authMode === "demo") return demoUser();
  return null;
});

/** For pages and server actions that need someone signed in. */
export async function requireUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/${await getLocale()}/sign-in`);
  // Suspended people can still read and sign out, but every page or action that needs an account refuses them.
  if (user.suspended) forbidden();
  return user;
}

/** Admin rights come only from users.role in the database. */
export async function requireAdmin(): Promise<AppUser> {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  return user;
}
