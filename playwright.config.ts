import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3419);
/** Where the stand-in for PostHog listens; the site sends its events here (see e2e/analytics.spec.ts). */
const posthogPort = port + 1;

// Every service key is blanked so the run uses the zero-config local database, demo
// sign-in and default map tiles, even when a developer's .env.local holds real keys.
const zeroConfig = {
  DATABASE_URL: "",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "",
  CLERK_SECRET_KEY: "",
  CLERK_WEBHOOK_SECRET: "",
  ARCJET_KEY: "",
  // A made-up key and a stand-in host, so the run proves events leave the browser and the server without a real account.
  NEXT_PUBLIC_POSTHOG_KEY: "phc_e2e_stand_in",
  NEXT_PUBLIC_POSTHOG_HOST: `http://127.0.0.1:${posthogPort}`,
  // The production build the tests run on loads sample places only when told to.
  ALLOW_SAMPLE_DATA: "true",
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
  NEXT_PUBLIC_MAP_TILE_URL: "",
  NEXT_PUBLIC_MAP_ATTRIBUTION: "",
  NEXT_PUBLIC_GEOCODER_URL: "",
  DEMO_MODE: "true",
};

const SUBMIT = "**/{submit,review,admin,analytics}.spec.ts";
const PHONE = {
  browserName: "chromium",
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
} as const;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "en-US",
    trace: "retain-on-failure",
  },
  // Submitting adds places, reviewing adds reviews and admin tests change members to the shared sample database, and other tests
  // count both, so these tests run in projects of their own, after everything else has finished.
  projects: [
    {
      name: "desktop",
      testIgnore: SUBMIT,
      use: { browserName: "chromium", viewport: { width: 1280, height: 800 } },
    },
    {
      name: "phone",
      testIgnore: SUBMIT,
      use: PHONE,
    },
    {
      name: "submit-desktop",
      testMatch: SUBMIT,
      dependencies: ["desktop", "phone"],
      use: { browserName: "chromium", viewport: { width: 1280, height: 800 } },
    },
    {
      name: "submit-phone",
      testMatch: SUBMIT,
      dependencies: ["desktop", "phone"],
      use: PHONE,
    },
  ],
  webServer: [
    {
      command: `bun run build && bun run start -p ${port}`,
      url: `http://localhost:${port}`,
      env: zeroConfig,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
    {
      command: `node e2e/posthog-stand-in.mjs ${posthogPort}`,
      url: `http://127.0.0.1:${posthogPort}/__events`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
