import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
// Fails dev, build and start with a clear message when the environment is misconfigured.
import { env } from "./lib/env";
import { securityHeaders } from "./lib/security-headers";

const withNextIntl = createNextIntlPlugin("./i18n/config.ts");

const nextConfig: NextConfig = {
  // PGlite loads its WebAssembly and data files from its own package folder.
  serverExternalPackages: ["@electric-sql/pglite"],
  // The local database applies these migrations at runtime.
  outputFileTracingIncludes: { "/*": ["./drizzle/migrations/**/*"] },
  // `next dev` otherwise writes its agent instructions into AGENTS.md in every clone, beside this project's CLAUDE.md.
  agentRules: false,
  // authInterrupts enables forbidden() for requireAdmin.
  experimental: { authInterrupts: true, agentUpgrade: false },
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders(env) }],
};

export default withNextIntl(nextConfig);
