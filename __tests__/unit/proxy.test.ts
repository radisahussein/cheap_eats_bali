import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import proxy, { config } from "@/proxy";

const run = (path: string, cookie?: string, language?: string) =>
  proxy(
    new NextRequest(`http://localhost${path}`, {
      headers: {
        ...(cookie ? { cookie: `${DEMO_USER_COOKIE}=${cookie}` } : {}),
        ...(language ? { "accept-language": language } : {}),
      },
    }),
    // The local proxy ignores the fetch event; Clerk's would need one.
    {} as never,
  );

const SEED_USER = "5eed0001-0000-4000-8000-000000000001";

describe("proxy without Clerk keys", () => {
  it("sends signed-out visitors of signed-in pages to sign in, in their language, and back", async () => {
    for (const locale of ["en", "id"]) {
      for (const path of [
        "/admin",
        "/submit",
        "/profile/me",
        "/admin/flags?x=1",
      ]) {
        const response = await run(`/${locale}${path}`);
        expect(response?.status, path).toBe(307);
        const location = new URL(response?.headers.get("location") ?? "");
        expect(location.pathname).toBe(`/${locale}/sign-in`);
        expect(location.searchParams.get("redirect_url")).toBe(
          `/${locale}${path}`,
        );
      }
    }
  });

  it("lets signed-in visitors and public pages through", async () => {
    for (const path of [
      "/en/admin",
      "/id/places/x",
      "/en/profile/ayu_demo",
      "/en/administrator",
    ]) {
      const response = await run(
        path,
        path === "/en/admin" ? SEED_USER : undefined,
      );
      expect(response?.headers.get("location"), path).toBeNull();
      expect(response?.status, path).toBe(200);
    }
  });
});

// Growth plan: every page has an /en and an /id address.
describe("proxy language addresses", () => {
  const redirectTo = async (path: string, language?: string) => {
    const response = await run(path, undefined, language);
    expect(response?.status, path).toBe(307);
    return new URL(response?.headers.get("location") ?? "").pathname;
  };

  it("sends a bare address to the language the browser asks for", async () => {
    expect(await redirectTo("/", "id-ID,id;q=0.9,en;q=0.5")).toBe("/id");
    expect(await redirectTo("/places/abc", "en-US,en;q=0.9")).toBe(
      "/en/places/abc",
    );
  });

  it("falls back to Indonesian when the browser names neither language", async () => {
    expect(await redirectTo("/", "fr-FR,de;q=0.9")).toBe("/id");
    expect(await redirectTo("/areas/ubud")).toBe("/id/areas/ubud");
  });

  it("sends an address that does not decode to a short not-found address in the same language", async () => {
    expect(await redirectTo("/profile/%E0%A4%A")).toBe("/404");
    expect(await redirectTo("/id/profile/%E0%A4%A")).toBe("/id/404");
  });

  it("leaves addresses that have one version for both languages alone", async () => {
    for (const path of ["/sitemap.xml", "/robots.txt", "/api/webhooks/clerk"]) {
      expect(await run(path), path).toBeUndefined();
    }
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
