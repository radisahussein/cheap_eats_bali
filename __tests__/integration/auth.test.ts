import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_USER_COOKIE } from "@/lib/constants";
import { buildSeed } from "@/lib/db/seed";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

const { users } = buildSeed();
const admin = users.find((u) => u.role === "admin");
const member = users.find((u) => u.role === "user");
if (!admin || !member) throw new Error("The seed needs an admin and a user");

/** Runs fn and returns the Next.js control-flow digest it threw, such as a redirect. */
async function digestOf(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (error) {
    return (error as { digest?: string }).digest;
  }
  return undefined;
}

async function loadAuth(env: Record<string, string> = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return {
    ...(await import("@/lib/auth")),
    ...(await import("@/lib/actions/auth")),
  };
}

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
});

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

describe("demo sign-in", () => {
  it("signs in a seeded demo user and returns to the page they asked for", async () => {
    const { demoSignIn, getCurrentUser } = await loadAuth();
    const digest = await digestOf(() =>
      demoSignIn(form({ userId: member.id, redirectTo: "/admin" })),
    );
    expect(digest).toMatch(/^NEXT_REDIRECT;.*;\/en\/admin;/);
    expect(jar.get(DEMO_USER_COOKIE)).toBe(member.id);
    expect((await getCurrentUser())?.username).toBe(member.username);
  });

  it("never redirects to another site", async () => {
    const { demoSignIn } = await loadAuth();
    // Browsers drop tabs and line breaks from addresses, so "/<tab>/evil.example" opens evil.example.
    for (const redirectTo of [
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "/..//evil.example/steal",
      "/.//evil.example",
      "/%2e%2e//evil.example",
      "https://evil.example/",
      "https://[",
    ]) {
      const digest = await digestOf(() =>
        demoSignIn(form({ userId: member.id, redirectTo })),
      );
      expect(digest, JSON.stringify(redirectTo)).toMatch(
        /^NEXT_REDIRECT;.*;\/en;/,
      );
    }
  });

  it("keeps the query of the page it returns to", async () => {
    const { demoSignIn } = await loadAuth();
    const digest = await digestOf(() =>
      demoSignIn(form({ userId: member.id, redirectTo: "/?q=babi+guling" })),
    );
    expect(digest).toMatch(/^NEXT_REDIRECT;.*;\/en\?q=babi\+guling;/);
  });

  it("keeps the language a page address already carries", async () => {
    const { demoSignIn } = await loadAuth();
    const digest = await digestOf(() =>
      demoSignIn(form({ userId: member.id, redirectTo: "/id/places/abc" })),
    );
    expect(digest).toMatch(/^NEXT_REDIRECT;.*;\/id\/places\/abc;/);
  });

  it("ignores a cookie that names someone who is not a demo user", async () => {
    const { getCurrentUser } = await loadAuth();
    jar.set(DEMO_USER_COOKIE, "5eed0001-0000-4000-8000-00000000abcd");
    expect(await getCurrentUser()).toBeNull();
    jar.set(DEMO_USER_COOKIE, "not-a-uuid");
    expect(await getCurrentUser()).toBeNull();
  });

  it("is impossible in a production build without DEMO_MODE=true", async () => {
    const { demoSignIn, getCurrentUser } = await loadAuth({
      NODE_ENV: "production",
    });
    await digestOf(() => demoSignIn(form({ userId: admin.id })));
    expect(jar.has(DEMO_USER_COOKIE)).toBe(false);
    jar.set(DEMO_USER_COOKIE, admin.id);
    expect(await getCurrentUser()).toBeNull();
  });

  it("works in a production build with DEMO_MODE=true", async () => {
    const { getCurrentUser } = await loadAuth({
      NODE_ENV: "production",
      DEMO_MODE: "true",
    });
    jar.set(DEMO_USER_COOKIE, admin.id);
    expect((await getCurrentUser())?.role).toBe("admin");
  });

  it("signs out by clearing the cookie", async () => {
    const { demoSignOut } = await loadAuth();
    jar.set(DEMO_USER_COOKIE, member.id);
    expect(await digestOf(demoSignOut)).toMatch(/^NEXT_REDIRECT;.*;\/en;/);
    expect(jar.has(DEMO_USER_COOKIE)).toBe(false);
  });
});

describe("requireUser and requireAdmin", () => {
  it("sends signed-out people to sign in", async () => {
    const { requireUser, requireAdmin } = await loadAuth();
    expect(await digestOf(requireUser)).toMatch(
      /^NEXT_REDIRECT;.*;\/en\/sign-in;/,
    );
    expect(await digestOf(requireAdmin)).toMatch(
      /^NEXT_REDIRECT;.*;\/en\/sign-in;/,
    );
  });

  it("forbids a signed-in person who is not an admin", async () => {
    const { requireAdmin } = await loadAuth();
    jar.set(DEMO_USER_COOKIE, member.id);
    expect(await digestOf(requireAdmin)).toBe("NEXT_HTTP_ERROR_FALLBACK;403");
  });

  it("lets the admin through, based on users.role in the database", async () => {
    const { requireAdmin } = await loadAuth();
    jar.set(DEMO_USER_COOKIE, admin.id);
    expect((await requireAdmin()).username).toBe(admin.username);
  });
});
