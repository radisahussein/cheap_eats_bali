/** The nine things the growth plan measures; a tenth needs a reason, because each one is a number someone reads every week. */
const ANALYTICS_EVENTS = [
  "place_opened",
  "directions_tapped",
  "share_tapped",
  "filter_applied",
  "search_submitted",
  "near_me_tapped",
  "sign_in_viewed",
  "place_submitted",
  "review_submitted",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

type Props = Record<string, string | number | boolean>;
type PostHog = typeof import("posthog-js")["default"];

let started: Promise<PostHog> | undefined;

/**
 * Starts PostHog in cookieless "always" mode: it stores nothing in the browser, not even a cookie or local storage,
 * and tells visitors apart by a daily-changing hash on its server, so the site needs no consent banner.
 * Safe to call again; only the first call starts it.
 */
export function startAnalytics(
  apiKey: string,
  apiHost: string,
  context: Props,
) {
  started ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(apiKey, {
      api_host: apiHost,
      defaults: "2026-05-30",
      cookieless_mode: "always",
      person_profiles: "identified_only",
      // Pages are named by their address only; no text typed into the site is captured automatically.
      autocapture: false,
      disable_session_recording: true,
    });
    posthog.register(context);
    return posthog;
  });
}

/** Records an event; does nothing until startAnalytics ran, which needs a PostHog key. */
export function track(event: AnalyticsEvent, props?: Props) {
  started?.then((posthog) => posthog.capture(event, props));
}
