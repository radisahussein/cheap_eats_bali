import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const protect = vi.fn();
const arcjet = vi.fn(() => ({ protect }));
vi.mock("@arcjet/next", () => ({
  default: arcjet,
  shield: vi.fn(),
  detectBot: vi.fn(),
  tokenBucket: vi.fn(),
}));

const request = (method: string, path = "/") =>
  new NextRequest(`http://localhost${path}`, { method });

const decision = (denied: boolean, rateLimit = false) => ({
  isDenied: () => denied,
  reason: { isRateLimit: () => rateLimit },
});

async function loadWithKey(key: string) {
  vi.resetModules();
  vi.stubEnv("ARCJET_KEY", key);
  return import("@/lib/arcjet");
}

beforeEach(() => {
  protect.mockReset();
  arcjet.mockClear();
});

describe("protectMutation without ARCJET_KEY", () => {
  it("allows everything and never creates an Arcjet client", async () => {
    const { protectMutation } = await loadWithKey("");
    expect(await protectMutation(request("POST"))).toBeNull();
    expect(arcjet).not.toHaveBeenCalled();
  });
});

describe("protectMutation with ARCJET_KEY", () => {
  it("checks every mutation, such as a server action POST", async () => {
    const { protectMutation } = await loadWithKey("ajkey_test");
    protect.mockResolvedValue(decision(false));
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      expect(await protectMutation(request(method, "/places/x"))).toBeNull();
    }
    expect(protect).toHaveBeenCalledTimes(4);
  });

  it("answers 429 when the rate limit is hit and 403 for other denials", async () => {
    const { protectMutation } = await loadWithKey("ajkey_test");
    protect.mockResolvedValueOnce(decision(true, true));
    expect((await protectMutation(request("POST")))?.status).toBe(429);
    protect.mockResolvedValueOnce(decision(true, false));
    expect((await protectMutation(request("POST")))?.status).toBe(403);
  });

  it("skips reads and signed webhooks", async () => {
    const { protectMutation } = await loadWithKey("ajkey_test");
    expect(await protectMutation(request("GET"))).toBeNull();
    expect(
      await protectMutation(request("POST", "/api/webhooks/clerk")),
    ).toBeNull();
    expect(protect).not.toHaveBeenCalled();
  });
});
