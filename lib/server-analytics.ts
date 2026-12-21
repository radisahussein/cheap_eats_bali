import { after } from "next/server";
import { env } from "./env";

/** The events the server sends, because they happen where the browser cannot vouch for them: a saved sign-up, place or review. */
type ServerEvent = "signed_up" | "place_added" | "review_added";

const TIMEOUT_MS = 3000;

/**
 * Schedules an event for PostHog's capture endpoint, doing nothing without a project key. after() keeps a serverless
 * function alive until the call ends without making the member's save or page wait for it, and a failure is swallowed
 * because counting must never break a save.
 * Each event goes under a new random id and makes no profile, so PostHog cannot tie two of a member's events together,
 * as the privacy page promises. Contributors are counted from the site's own database instead.
 */
export function serverTrack(
  event: ServerEvent,
  properties: Record<string, string> = {},
) {
  const apiKey = env.NEXT_PUBLIC_POSTHOG_KEY;
  if (apiKey) after(() => send(apiKey, event, properties));
}

async function send(
  apiKey: string,
  event: ServerEvent,
  properties: Record<string, string>,
) {
  try {
    await fetch(new URL("/capture/", env.NEXT_PUBLIC_POSTHOG_HOST), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        event,
        distinct_id: crypto.randomUUID(),
        properties: { ...properties, $process_person_profile: false },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The event is lost; the member's action already succeeded.
  }
}
