/**
 * The visitor-facing events of the growth plan. The ninth, page_view, PostHog sends by itself, and signed_up,
 * place_added and review_added come from the server (lib/server-analytics.ts).
 */
const ANALYTICS_EVENTS = [
  "place_opened",
  "directions_tapped",
  "share_tapped",
  "area_page_viewed",
  "filter_used",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

type Props = Record<string, string | number | boolean>;
type PostHog = typeof import("posthog-js")["default"];

let started: Promise<PostHog> | undefined;

/**
 * A page opened directly runs its own effects before the layout's Analytics component starts PostHog, so an event
 * tracked that early waits here. The cap keeps a site with no PostHog key, which never starts, from collecting them.
 */
const MAX_WAITING = 20;
let waiting: [AnalyticsEvent, Props | undefined][] = [];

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
      // The browser never identifies anyone, so no anonymous visitor gets a person profile.
      person_profiles: "never",
      // Pages are named by their address only; no text typed into the site is captured automatically.
      autocapture: false,
      disable_session_recording: true,
    });
    posthog.register(context);
    for (const [event, props] of waiting) posthog.capture(event, props);
    waiting = [];
    return posthog;
  });
}

/** Records an event. Before startAnalytics ran it waits; with no PostHog key it is dropped once the wait is full. */
export function track(event: AnalyticsEvent, props?: Props) {
  if (started) {
    started.then((posthog) => posthog.capture(event, props));
  } else if (waiting.length < MAX_WAITING) {
    waiting.push([event, props]);
  }
}

/** Where a place page visit came from, as the plan's place_opened event names it. */
export type OpenSource =
  | "map"
  | "list"
  | "area_page"
  | "share"
  | "qr"
  | "direct";

let currentPath: string | undefined;

/** Called by the layout after each page change; a page's own effects run first, so they still see the page left behind. */
export function recordPath(path: string) {
  currentPath = path;
}

/** The page a visitor came from: the last in-app page, which soft navigation leaves out of document.referrer, else the referrer's. */
export function cameFromPath(referrer: string, origin: string) {
  if (currentPath) return currentPath;
  return referrer.startsWith(`${origin}/`) ? new URL(referrer).pathname : null;
}

/**
 * Reads a place page visit's source from its link tags and the path it came from (null: another site, or none). A
 * visit from the home page is null: the map or list already counted that open when the place was chosen there.
 */
export function placePageSource(
  search: string,
  cameFrom: string | null,
): OpenSource | null {
  const tag = new URLSearchParams(search).get("utm_source");
  if (tag === "share" || tag === "qr") return tag;
  if (cameFrom === null) return "direct";
  if (/^\/[a-z]{2}\/?$/.test(cameFrom)) return null;
  return /^\/[a-z]{2}\/areas\//.test(cameFrom) ? "area_page" : "direct";
}
