import arcjet, { detectBot, shield, tokenBucket } from "@arcjet/next";
import type { NextRequest } from "next/server";
import { env } from "./env";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// Webhooks come from Clerk's servers, which bot detection would block; their signature is the protection.
const SIGNED_WEBHOOKS = /^\/api\/webhooks\//;

const aj = env.ARCJET_KEY
  ? arcjet({
      key: env.ARCJET_KEY,
      characteristics: ["ip.src"],
      rules: [
        shield({ mode: "LIVE" }),
        detectBot({ mode: "LIVE", allow: ["CATEGORY:SEARCH_ENGINE"] }),
        tokenBucket({
          mode: "LIVE",
          refillRate: 10,
          interval: 60,
          capacity: 20,
        }),
      ],
    })
  : null;

/** Server actions and API writes: every request that is not a read. */
export function isMutation(req: NextRequest) {
  return (
    !READ_METHODS.has(req.method) && !SIGNED_WEBHOOKS.test(req.nextUrl.pathname)
  );
}

/** Runs Arcjet on every mutation when ARCJET_KEY is set; returns a response only when it blocks the request. */
export async function protectMutation(req: NextRequest) {
  if (!aj || !isMutation(req)) return null;
  const decision = await aj.protect(req, { requested: 1 });
  if (!decision.isDenied()) return null;
  const limited = decision.reason.isRateLimit();
  return Response.json(
    {
      success: false,
      error: limited
        ? "Too many requests. Wait a moment and try again."
        : "This request was blocked.",
    },
    { status: limited ? 429 : 403 },
  );
}
