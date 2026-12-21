import { createHmac, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { POST as WebhookPost } from "@/app/api/webhooks/clerk/route";
import type { Db } from "@/lib/db";
import { places, users } from "@/lib/db/schema";

const key = Buffer.from("cheap-eats-test-webhook-key-0123");
const SECRET = `whsec_${key.toString("base64")}`;

let POST: typeof WebhookPost;
let db: Db;
const posthog = vi.fn(async (..._args: unknown[]) => new Response("{}"));

beforeAll(async () => {
  vi.stubEnv("CLERK_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
  vi.stubGlobal("fetch", posthog);
  ({ POST } = await import("@/app/api/webhooks/clerk/route"));
  ({ db } = await import("@/lib/db"));
});

/** Signs the body the way Clerk (Svix) does. */
function clerkEvent(type: string, data: object, signingKey = key) {
  const body = JSON.stringify({ type, object: "event", data });
  const id = `msg_${randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", signingKey)
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return new NextRequest("http://localhost/api/webhooks/clerk", {
    method: "POST",
    body,
    headers: {
      "content-type": "application/json",
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": `v1,${signature}`,
    },
  });
}

const account = (id: string, username: string) => ({
  id,
  username,
  image_url: `https://img.example.test/${username}.png`,
});

const rowsFor = (clerkId: string) =>
  db.select().from(users).where(eq(users.clerkId, clerkId));

describe("Clerk webhook", () => {
  it("answers 400 and writes nothing when a signed event carries malformed user data", async () => {
    const bad = {
      id: "user_malformed",
      username: "x".repeat(65),
      image_url: "not a url",
    };
    const response = await POST(clerkEvent("user.created", bad));
    expect(response.status).toBe(400);
    expect(await rowsFor("user_malformed")).toHaveLength(0);
  });

  it("answers 400 and deletes nothing when a signed user.deleted names an account Clerk does not own", async () => {
    // Security pass: Zod checks every webhook input, so only a Clerk user id can be deleted, never a demo account.
    const response = await POST(
      clerkEvent("user.deleted", { id: "demo:admin", deleted: true }),
    );
    expect(response.status).toBe(400);
    expect(await rowsFor("demo:admin")).toHaveLength(1);
  });

  it("rejects a bad signature and writes nothing", async () => {
    const forged = clerkEvent(
      "user.created",
      account("user_forged", "forged"),
      Buffer.from("not-the-real-signing-key-at-all!"),
    );
    const response = await POST(forged);
    expect(response.status).toBe(400);
    expect(await rowsFor("user_forged")).toHaveLength(0);
  });

  it("stores a user once even when Clerk delivers user.created twice", async () => {
    const created = account("user_twice", "twice");
    expect((await POST(clerkEvent("user.created", created))).status).toBe(200);
    expect((await POST(clerkEvent("user.created", created))).status).toBe(200);
    expect(await rowsFor("user_twice")).toHaveLength(1);
  });

  // Growth plan: signed_up comes from the server, once per account, whichever of Clerk's events or the first visit sees it first.
  it("sends signed_up to PostHog once for a new account, not again for a repeat delivery or an update", async () => {
    posthog.mockClear();
    const created = account("user_counted", "counted");
    await POST(clerkEvent("user.created", created));
    await POST(clerkEvent("user.created", created));
    await POST(clerkEvent("user.updated", created));
    const [user] = await rowsFor("user_counted");
    const bodies = posthog.mock.calls.map(([, init]) =>
      JSON.parse(String((init as RequestInit).body)),
    );
    expect(bodies).toEqual([
      expect.objectContaining({
        event: "signed_up",
        distinct_id: expect.not.stringContaining(user.id),
      }),
    ]);
  });

  // A new account whose username another member already holds must fail loudly, not be stored as nobody.
  it("fails, and counts no sign-up, when a new account's username is already taken", async () => {
    await POST(clerkEvent("user.created", account("user_first", "samename")));
    posthog.mockClear();
    await expect(
      POST(clerkEvent("user.created", account("user_second", "samename"))),
    ).rejects.toThrow();
    expect(await rowsFor("user_second")).toHaveLength(0);
    expect(posthog).not.toHaveBeenCalled();
  });

  it("applies user.updated to the username and avatar", async () => {
    await POST(clerkEvent("user.created", account("user_rename", "before")));
    await POST(clerkEvent("user.updated", account("user_rename", "after")));
    const [row] = await rowsFor("user_rename");
    expect(row.username).toBe("after");
    expect(row.avatarUrl).toBe("https://img.example.test/after.png");
  });

  it("deletes a user who added a place and keeps the place", async () => {
    await POST(clerkEvent("user.created", account("user_gone", "gone")));
    const [user] = await rowsFor("user_gone");
    const [place] = await db
      .insert(places)
      .values({
        submittedBy: user.id,
        name: "Warung Uji",
        slug: "warung-uji-canggu",
        description: "A test warung for the webhook",
        lat: "-8.65",
        lng: "115.14",
        area: "Canggu",
        category: "warung",
        priceRange: "<20k",
      })
      .returning();

    const response = await POST(
      clerkEvent("user.deleted", { id: "user_gone", deleted: true }),
    );

    expect(response.status).toBe(200);
    expect(await rowsFor("user_gone")).toHaveLength(0);
    const [kept] = await db
      .select()
      .from(places)
      .where(eq(places.id, place.id));
    expect(kept.submittedBy).toBeNull();
  });
});
