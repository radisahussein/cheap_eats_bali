import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { deleteClerkUser, upsertClerkUser } from "@/lib/queries/users";

const accountSchema = z.object({
  id: z.string().startsWith("user_").max(100),
  username: z.string().max(64).nullable(),
  image_url: z.url().max(500).nullable(),
});

export async function POST(req: NextRequest) {
  const signingSecret = env.CLERK_WEBHOOK_SECRET;
  if (!signingSecret) {
    return Response.json(
      { success: false, error: "The Clerk webhook is not configured." },
      { status: 503 },
    );
  }

  let event: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    event = await verifyWebhook(req, { signingSecret });
  } catch {
    return Response.json(
      { success: false, error: "Invalid webhook signature." },
      { status: 400 },
    );
  }

  if (event.type === "user.created" || event.type === "user.updated") {
    const account = accountSchema.safeParse(event.data);
    if (!account.success) {
      return Response.json(
        { success: false, error: "Invalid user data." },
        { status: 400 },
      );
    }
    await upsertClerkUser({
      clerkId: account.data.id,
      username: account.data.username,
      avatarUrl: account.data.image_url,
    });
  }
  if (event.type === "user.deleted" && event.data.id) {
    await deleteClerkUser(event.data.id);
  }
  return Response.json({ success: true });
}
