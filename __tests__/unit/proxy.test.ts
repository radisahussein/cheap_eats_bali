import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import proxy, { config } from "@/proxy";

const run = (path: string, cookie?: string) =>
  proxy(
    new NextRequest(`http://localhost${path}`, {
      headers: cookie ? { cookie: `${DEMO_USER_COOKIE}=${cookie}` } : {},
    }),
    // The local proxy ignores the fetch event; Clerk's would need one.
    {} as never,
  );

describe("proxy without Clerk keys", () => {
  it("sends signed-out visitors of signed-in pages to sign in and back", async () => {
    for (const path of [
      "/admin",
      "/submit",
      "/profile/me",
      "/admin/flags?x=1",
    ]) {
      const response = await run(path);
      expect(response?.status, path).toBe(307);
      const location = new URL(response?.headers.get("location") ?? "");
      expect(location.pathname).toBe("/sign-in");
      expect(location.searchParams.get("redirect_url")).toBe(path);
    }
  });

  it("leaves public pages and signed-in visitors alone", async () => {
    expect(await run("/")).toBeUndefined();
    expect(await run("/profile/ayu_demo")).toBeUndefined();
    expect(await run("/administrator")).toBeUndefined();
    expect(
      await run("/admin", "5eed0001-0000-4000-8000-000000000001"),
    ).toBeUndefined();
  });
});

// Security pass: Arcjet runs in the proxy, so every path that can reach a server action must pass through it.
describe("proxy matcher", () => {
  const matches = (url: string) =>
    unstable_doesMiddlewareMatch({ config, url, nextConfig: {} });

  it("runs on paths that look like files, because a dynamic page still answers them", () => {
    // A server action posted to /places/<id>.css runs in the place page, so skipping it skipped Arcjet.
    for (const path of [
      "/places/5eed0002-0000-4000-8000-000000000001.css",
      "/places/photo.png",
      "/profile/ayu_demo.js",
      "/icon.svg",
    ]) {
      expect(matches(path), path).toBe(true);
    }
  });

  it("runs on pages and skips only Next.js's own files", () => {
    expect(matches("/")).toBe(true);
    expect(matches("/places/5eed0002-0000-4000-8000-000000000001")).toBe(true);
    expect(matches("/_next/static/chunks/main.js")).toBe(false);
    expect(matches("/_next/image")).toBe(false);
  });
});
