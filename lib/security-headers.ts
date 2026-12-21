import type { Env } from "./env";

const CLOUDFLARE_CHALLENGES = "https://challenges.cloudflare.com";
// Clerk's abuse and fraud checks answer on ports other than 443, and a source without a port allows 443 only.
const CLERK_PROTECT = "https://*.protect.clerk.com";

/** Clerk's Frontend API, which serves Clerk's scripts and answers its requests; the publishable key carries its host in base64, ending in "$". */
function clerkFrontendApi(publishableKey: string) {
  return `https://${atob(publishableKey.split("_")[2]).replace(/\$$/, "")}`;
}

/** PostHog Cloud loads its scripts from a sibling host (us-assets.i.posthog.com); a self-hosted or proxied PostHog serves both from one. */
function postHogSource(host: string) {
  const { hostname, origin } = new URL(host);
  return hostname.endsWith(".posthog.com") ? "https://*.posthog.com" : origin;
}

/**
 * Each page may load from this site, the map tiles and the address search, and from an outside service only when
 * its keys are set. Built when Next.js reads its config, so it follows the environment the build sees.
 */
function contentSecurityPolicy(env: Env): string {
  const clerkKey = env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const clerk = clerkKey ? clerkFrontendApi(clerkKey) : false;
  const cloudinary = Boolean(env.CLOUDINARY_API_SECRET);
  const posthog = Boolean(env.NEXT_PUBLIC_POSTHOG_KEY);
  const directives: Record<string, (string | false)[]> = {
    "default-src": ["'self'"],
    // Next.js sends each page's data in inline scripts, which a header fixed at build time cannot name by nonce;
    // React needs eval only in development.
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      env.NODE_ENV === "development" && "'unsafe-eval'",
      clerk,
      clerk && CLOUDFLARE_CHALLENGES,
      clerk && CLERK_PROTECT,
      posthog && postHogSource(env.NEXT_PUBLIC_POSTHOG_HOST),
    ],
    // Leaflet and React place things with style attributes, and Clerk styles its forms at run time.
    "style-src": ["'self'", "'unsafe-inline'"],
    // Leaflet fills {s} with a subdomain of its own choosing.
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      new URL(env.NEXT_PUBLIC_MAP_TILE_URL.replace("{s}", "*")).origin,
      cloudinary && "https://res.cloudinary.com",
      clerk && "https://img.clerk.com",
    ],
    "connect-src": [
      "'self'",
      new URL(env.NEXT_PUBLIC_GEOCODER_URL).origin,
      cloudinary && "https://api.cloudinary.com",
      posthog && postHogSource(env.NEXT_PUBLIC_POSTHOG_HOST),
      clerk,
      clerk && `${CLERK_PROTECT}:*`,
      clerk && "https://clerk-telemetry.com",
      clerk && "https://*.clerk-telemetry.com",
    ],
    "frame-src": [
      "'self'",
      clerk && CLOUDFLARE_CHALLENGES,
      clerk && CLERK_PROTECT,
    ],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources.filter(Boolean)].join(" "))
    .join("; ");
}

/** Sent with every response; see next.config.ts. */
export const securityHeaders = (env: Env) => [
  { key: "Content-Security-Policy", value: contentSecurityPolicy(env) },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // OpenStreetMap's tile servers turn away requests that name no site, so other sites still get the origin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The Near me button asks for this site's location; nothing else here uses a device.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), browsing-topics=()",
  },
];
