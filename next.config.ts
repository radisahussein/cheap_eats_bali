import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
// Fails dev, build and start with a clear message when the environment is misconfigured.
import "./lib/env";

const withNextIntl = createNextIntlPlugin("./i18n/config.ts");

const nextConfig: NextConfig = {
  // PGlite loads its WebAssembly and data files from its own package folder.
  serverExternalPackages: ["@electric-sql/pglite"],
  // The local database applies these migrations at runtime.
  outputFileTracingIncludes: { "/*": ["./drizzle/migrations/**/*"] },
  // Enables forbidden() for requireAdmin.
  experimental: { authInterrupts: true },
};

export default withNextIntl(nextConfig);
