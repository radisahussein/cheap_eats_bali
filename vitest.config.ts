import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    // next-intl imports next/navigation without a file extension, which only Vite can resolve.
    server: { deps: { inline: [/next-intl/] } },
    setupFiles: ["__tests__/setup.ts"],
    include: ["__tests__/**/*.test.{ts,tsx}"],
    // The first query in a file starts PGlite and applies every migration,
    // which takes several seconds while test files run in parallel.
    testTimeout: 20_000,
    // Tests always run on the built-in sample database with no outside
    // services, even when a developer's shell or .env.local sets real keys.
    env: {
      DATABASE_URL: "",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "",
      CLERK_SECRET_KEY: "",
      CLERK_WEBHOOK_SECRET: "",
      ARCJET_KEY: "",
      NEXT_PUBLIC_POSTHOG_KEY: "",
      DEMO_MODE: "",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
