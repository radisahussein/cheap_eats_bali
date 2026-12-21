import { z } from "zod";

// An empty value (KEY= in a .env file or a blank Vercel field) means "not set".
const blank = (value: unknown) => (value === "" ? undefined : value);
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blank, schema.optional());

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    DATABASE_URL: optional(z.url({ protocol: /^postgres(ql)?$/ })),
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: optional(z.string().startsWith("pk_")),
    CLERK_SECRET_KEY: optional(z.string().startsWith("sk_")),
    CLERK_WEBHOOK_SECRET: optional(z.string().startsWith("whsec_")),
    DEMO_MODE: optional(z.enum(["true", "false"])),
    ARCJET_KEY: optional(z.string().startsWith("ajkey_")),
    // The address the site is served at, for canonical links, the sitemap and link previews. Unset: the production
    // address Vercel reports in VERCEL_PROJECT_PRODUCTION_URL (a host name), and on no host at all, localhost.
    NEXT_PUBLIC_SITE_URL: optional(z.url({ protocol: /^https?$/ })),
    VERCEL_PROJECT_PRODUCTION_URL: optional(z.string()),
    // The verification code Google Search Console shows for the "HTML tag" method.
    GOOGLE_SITE_VERIFICATION: optional(z.string()),
    // Sample places may be shown only where this is "true" (a demo or a test run); see seedsSampleData.
    ALLOW_SAMPLE_DATA: optional(z.enum(["true", "false"])),
    // Switches for the two site tests; "on" splits visitors between the versions, anything else shows the current one.
    EXPERIMENT_HOME_VIEW: optional(z.enum(["on", "off"])),
    EXPERIMENT_SHARE_BUTTON: optional(z.enum(["on", "off"])),
    NEXT_PUBLIC_POSTHOG_KEY: optional(z.string()),
    NEXT_PUBLIC_POSTHOG_HOST: z.preprocess(
      blank,
      z.url().default("https://us.i.posthog.com"),
    ),
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: optional(z.string()),
    CLOUDINARY_API_KEY: optional(z.string()),
    CLOUDINARY_API_SECRET: optional(z.string()),
    // Salts the hash that stands in for a visitor's IP address when they react without signing in.
    IP_HASH_SALT: optional(z.string().min(16)),
    // Leaflet fills in {s}, {z}, {x} and {y}; the attribution is HTML that Leaflet renders as given.
    NEXT_PUBLIC_MAP_TILE_URL: z.preprocess(
      blank,
      z
        .string()
        .regex(/^https:\/\/\S+$/)
        .default("https://tile.openstreetmap.org/{z}/{x}/{y}.png"),
    ),
    NEXT_PUBLIC_MAP_ATTRIBUTION: z.preprocess(
      blank,
      z
        .string()
        .default(
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        ),
    ),
    // A Nominatim-compatible search the submit step uses to find an address; the visitor's browser calls it.
    NEXT_PUBLIC_GEOCODER_URL: z.preprocess(
      blank,
      z
        .string()
        .regex(/^https:\/\/\S+$/)
        .default("https://nominatim.openstreetmap.org/search"),
    ),
  })
  .superRefine((env, ctx) => {
    const groups = [
      ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"],
      [
        "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET",
      ],
    ] as const;
    for (const keys of groups) {
      const set = keys.filter((key) => env[key] !== undefined);
      if (set.length > 0 && set.length < keys.length) {
        ctx.addIssue({
          code: "custom",
          path: [keys.find((key) => env[key] === undefined) ?? keys[0]],
          message: `Set all of ${keys.join(", ")}, or none of them.`,
        });
      }
    }
    if (
      env.NODE_ENV === "production" &&
      env.DATABASE_URL &&
      !env.IP_HASH_SALT
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["IP_HASH_SALT"],
        message:
          "Set IP_HASH_SALT to a random value of 16 or more characters when DATABASE_URL is set; the built-in fallback is public.",
      });
    }
    if (env.DEMO_MODE === "true" && env.CLERK_SECRET_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["DEMO_MODE"],
        message:
          "DEMO_MODE=true cannot be combined with Clerk keys. Remove one of them.",
      });
    }
  })
  .transform((env) => ({
    ...env,
    NEXT_PUBLIC_SITE_URL:
      env.NEXT_PUBLIC_SITE_URL ??
      (env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000"),
  }));

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Invalid environment variables. Fix them in .env.local or your host's settings (see .env.example):\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

type AuthMode = "clerk" | "demo" | "off";

/** Clerk when its keys exist; otherwise the cookie-based demo sign-in, which a production build allows only with DEMO_MODE=true. */
export function getAuthMode(env: Env): AuthMode {
  if (env.CLERK_SECRET_KEY) return "clerk";
  if (env.NODE_ENV !== "production" || env.DEMO_MODE === "true") return "demo";
  return "off";
}

export const env = parseEnv(process.env);
/** A production build with a database requires IP_HASH_SALT; the fallback only keeps local runs working. */
export const ipHashSalt = env.IP_HASH_SALT ?? "cheap-eats-dev-salt-not-secret";
export const authMode = getAuthMode(env);
/** Without DATABASE_URL the app runs on a built-in database filled with made-up sample places. */
export const usesSampleData = !env.DATABASE_URL;

/**
 * Whether sample places get loaded. A production build without a database would otherwise show them to the public,
 * so it starts empty unless ALLOW_SAMPLE_DATA=true says this is a demo.
 */
export const seedsSampleData = (source: Env) =>
  !source.DATABASE_URL &&
  (source.NODE_ENV !== "production" || source.ALLOW_SAMPLE_DATA === "true");
export const loadsSampleData = seedsSampleData(env);
/** Photo uploads need all three Cloudinary values; without them the submit form hides its photo field. */
export const usesCloudinary = Boolean(env.CLOUDINARY_API_SECRET);

/** The tile server's address without the tile path, for an early connection; {s} gets "a", the first of Leaflet's default subdomains. */
export const tileOrigin = (tileUrl: string) =>
  new URL(tileUrl.replace("{s}", "a")).origin;
