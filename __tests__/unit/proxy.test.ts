import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import proxy from "@/proxy";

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
    expect(await run("/profile/demo_ayu")).toBeUndefined();
    expect(await run("/administrator")).toBeUndefined();
    expect(
      await run("/admin", "5eed0001-0000-4000-8000-000000000001"),
    ).toBeUndefined();
  });
});
