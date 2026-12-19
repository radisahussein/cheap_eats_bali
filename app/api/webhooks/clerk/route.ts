import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { deleteClerkUser, upsertClerkUser } from "@/lib/queries/users";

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
    await upsertClerkUser({
      clerkId: event.data.id,
      username: event.data.username,
      avatarUrl: event.data.image_url,
    });
  }
  if (event.type === "user.deleted" && event.data.id) {
    await deleteClerkUser(event.data.id);
  }
  return Response.json({ success: true });
}
