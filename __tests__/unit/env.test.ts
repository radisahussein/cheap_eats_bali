import { describe, expect, it } from "vitest";
import { getAuthMode, parseEnv, tileOrigin } from "@/lib/env";

const clerkKeys = {
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_abc",
  CLERK_SECRET_KEY: "sk_test_abc",
};

describe("parseEnv", () => {
  it("accepts an empty environment", () => {
    const env = parseEnv({});
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.NEXT_PUBLIC_POSTHOG_HOST).toBe("https://us.i.posthog.com");
  });

  it("treats blank values as unset", () => {
    expect(parseEnv({ DATABASE_URL: "", CLERK_SECRET_KEY: "" })).toMatchObject({
      DATABASE_URL: undefined,
      CLERK_SECRET_KEY: undefined,
    });
  });

  it("accepts a Neon connection string", () => {
    const url = "postgresql://user:pw@ep-x.neon.tech/neondb?sslmode=require";
    expect(parseEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it("names the missing Clerk key when only one is set", () => {
    expect(() =>
      parseEnv({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_abc" }),
    ).toThrow(/Set all of NEXT_PUBLIC_CLERK[\s\S]*at CLERK_SECRET_KEY/);
  });

  it("rejects a database URL that is not Postgres", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://x@y/z" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("requires IP_HASH_SALT in production once a database is set", () => {
    const url = "postgresql://user:pw@ep-x.neon.tech/neondb";
    expect(() =>
      parseEnv({ NODE_ENV: "production", DATABASE_URL: url }),
    ).toThrow(/IP_HASH_SALT/);
    expect(() => parseEnv({ NODE_ENV: "production" })).not.toThrow();
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        DATABASE_URL: url,
        IP_HASH_SALT: "a-random-value-of-32-characters!!",
      }),
    ).not.toThrow();
  });

  it("rejects DEMO_MODE=true next to Clerk keys", () => {
    expect(() => parseEnv({ ...clerkKeys, DEMO_MODE: "true" })).toThrow(
      /DEMO_MODE=true cannot be combined with Clerk keys/,
    );
  });

  it("requires all three Cloudinary values together", () => {
    expect(() => parseEnv({ CLOUDINARY_API_KEY: "123" })).toThrow(
      /NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME/,
    );
  });
});

describe("getAuthMode", () => {
  it("uses Clerk whenever its keys exist", () => {
    expect(
      getAuthMode(parseEnv({ ...clerkKeys, NODE_ENV: "development" })),
    ).toBe("clerk");
    expect(
      getAuthMode(parseEnv({ ...clerkKeys, NODE_ENV: "production" })),
    ).toBe("clerk");
  });

  it("offers the demo sign-in in development without Clerk keys", () => {
    expect(getAuthMode(parseEnv({ NODE_ENV: "development" }))).toBe("demo");
  });

  it("turns sign-in off in a production build unless DEMO_MODE=true", () => {
    expect(getAuthMode(parseEnv({ NODE_ENV: "production" }))).toBe("off");
    expect(
      getAuthMode(parseEnv({ NODE_ENV: "production", DEMO_MODE: "false" })),
    ).toBe("off");
    expect(
      getAuthMode(parseEnv({ NODE_ENV: "production", DEMO_MODE: "true" })),
    ).toBe("demo");
  });
});

// The map pages open the tile server's connection early, so the first tiles are not held up by it.
describe("tileOrigin", () => {
  it("is the host of the default OpenStreetMap tiles", () => {
    expect(tileOrigin(parseEnv({}).NEXT_PUBLIC_MAP_TILE_URL)).toBe(
      "https://tile.openstreetmap.org",
    );
  });

  it("fills a {s} subdomain with Leaflet's first one instead of failing the page", () => {
    expect(
      tileOrigin("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"),
    ).toBe("https://a.basemaps.cartocdn.com");
  });
});

// Growth plan: canonical links, the sitemap and WhatsApp shares must never name localhost on a deployed site.
describe("NEXT_PUBLIC_SITE_URL", () => {
  it("uses the address that was set", () => {
    expect(
      parseEnv({ NEXT_PUBLIC_SITE_URL: "https://cheapeats.example" })
        .NEXT_PUBLIC_SITE_URL,
    ).toBe("https://cheapeats.example");
  });

  it("falls back to Vercel's production host, then to localhost", () => {
    expect(
      parseEnv({ VERCEL_PROJECT_PRODUCTION_URL: "cheap-eats-bali.vercel.app" })
        .NEXT_PUBLIC_SITE_URL,
    ).toBe("https://cheap-eats-bali.vercel.app");
    expect(parseEnv({ NEXT_PUBLIC_SITE_URL: "" }).NEXT_PUBLIC_SITE_URL).toBe(
      "http://localhost:3000",
    );
  });
});
