import { describe, expect, it } from "vitest";
import { parseEnv, seedsSampleData } from "@/lib/env";

// Growth plan: CHEB-2's sample places must never show on the live site.
const load = (source: Record<string, string>) =>
  seedsSampleData(parseEnv(source));

describe("seedsSampleData", () => {
  it("loads sample places in development and test runs without a database", () => {
    expect(load({ NODE_ENV: "development" })).toBe(true);
    expect(load({ NODE_ENV: "test" })).toBe(true);
  });

  it("starts a production build without a database empty", () => {
    expect(load({ NODE_ENV: "production" })).toBe(false);
  });

  it("loads them in production only when a demo asks for it", () => {
    expect(load({ NODE_ENV: "production", ALLOW_SAMPLE_DATA: "true" })).toBe(
      true,
    );
  });

  it("never loads them into a real database", () => {
    const url = "postgresql://user:pw@ep-x.neon.tech/neondb?sslmode=require";
    expect(load({ NODE_ENV: "development", DATABASE_URL: url })).toBe(false);
  });
});
