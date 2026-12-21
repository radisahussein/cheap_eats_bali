import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";
import { securityHeaders } from "@/lib/security-headers";

// Security pass: every response carries a Content-Security-Policy that allows the map tiles, and Clerk, Cloudinary
// and PostHog only once their keys are set, plus frame-ancestors, nosniff, Referrer-Policy and Permissions-Policy.

const headersFor = (env: Record<string, string>) =>
  Object.fromEntries(
    securityHeaders(parseEnv(env)).map(({ key, value }) => [key, value]),
  );

/** The policy as each directive's list of sources. */
const policyFor = (env: Record<string, string>) =>
  Object.fromEntries(
    headersFor(env)
      ["Content-Security-Policy"].split("; ")
      .map((directive) => {
        const [name, ...sources] = directive.split(" ");
        return [name, sources];
      }),
  );

// A made-up Clerk development instance at cheap-eats-42.clerk.accounts.dev; the key carries that host in base64.
const services = {
  NODE_ENV: "production",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
    "pk_test_Y2hlYXAtZWF0cy00Mi5jbGVyay5hY2NvdW50cy5kZXYk",
  CLERK_SECRET_KEY: "sk_test_not-a-real-key",
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "cheap-eats-bali",
  CLOUDINARY_API_KEY: "614285937216845",
  CLOUDINARY_API_SECRET: "not-a-real-secret",
  NEXT_PUBLIC_POSTHOG_KEY: "phc_not-a-real-key",
  NEXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com",
};

describe("security headers", () => {
  it("lets a page with no services load only from this site, the OpenStreetMap tiles and the address search", () => {
    expect(policyFor({ NODE_ENV: "production" })).toEqual({
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:", "blob:", "https://tile.openstreetmap.org"],
      "connect-src": ["'self'", "https://nominatim.openstreetmap.org"],
      "frame-src": ["'self'"],
      "worker-src": ["'self'", "blob:"],
      "object-src": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'"],
      "frame-ancestors": ["'none'"],
    });
  });

  it("allows Clerk, Cloudinary and PostHog once their keys are set", () => {
    const policy = policyFor(services);
    expect(policy["script-src"]).toEqual([
      "'self'",
      "'unsafe-inline'",
      "https://cheap-eats-42.clerk.accounts.dev",
      "https://challenges.cloudflare.com",
      "https://*.protect.clerk.com",
      "https://*.posthog.com",
    ]);
    expect(policy["img-src"]).toEqual([
      "'self'",
      "data:",
      "blob:",
      "https://tile.openstreetmap.org",
      "https://res.cloudinary.com",
      "https://img.clerk.com",
    ]);
    expect(policy["connect-src"]).toEqual([
      "'self'",
      "https://nominatim.openstreetmap.org",
      "https://api.cloudinary.com",
      "https://*.posthog.com",
      "https://cheap-eats-42.clerk.accounts.dev",
      "https://*.protect.clerk.com:*",
      "https://clerk-telemetry.com",
      "https://*.clerk-telemetry.com",
    ]);
    expect(policy["frame-src"]).toEqual([
      "'self'",
      "https://challenges.cloudflare.com",
      "https://*.protect.clerk.com",
    ]);
  });

  it("allows a self-hosted PostHog by its own address", () => {
    const policy = policyFor({
      NODE_ENV: "production",
      NEXT_PUBLIC_POSTHOG_KEY: services.NEXT_PUBLIC_POSTHOG_KEY,
      NEXT_PUBLIC_POSTHOG_HOST: "https://insights.example.org/ingest",
    });
    expect(policy["script-src"]).toContain("https://insights.example.org");
    expect(policy["connect-src"]).toContain("https://insights.example.org");
  });

  it("follows a tile and address search provider set in the environment", () => {
    const policy = policyFor({
      NODE_ENV: "production",
      NEXT_PUBLIC_MAP_TILE_URL:
        "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      NEXT_PUBLIC_GEOCODER_URL:
        "https://eu1.locationiq.com/v1/search?key=not-a-real-key",
    });
    expect(policy["img-src"]).toContain("https://*.basemaps.cartocdn.com");
    expect(policy["img-src"]).not.toContain("https://tile.openstreetmap.org");
    expect(policy["connect-src"]).toEqual([
      "'self'",
      "https://eu1.locationiq.com",
    ]);
  });

  it("allows eval only in development, where React needs it", () => {
    expect(policyFor({ NODE_ENV: "development" })["script-src"]).toEqual([
      "'self'",
      "'unsafe-inline'",
      "'unsafe-eval'",
    ]);
  });

  it("stops sniffing, sends other sites only the origin as referrer and turns off unused device features", () => {
    const headers = headersFor({ NODE_ENV: "production" });
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), browsing-topics=()",
    );
  });
});
