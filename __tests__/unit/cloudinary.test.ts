import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllEnvs());

const MEMBER_ID = "5eed0001-0000-4000-8000-000000000001";

async function load() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "demo");
  vi.stubEnv("CLOUDINARY_API_KEY", "123456");
  vi.stubEnv("CLOUDINARY_API_SECRET", "s3cret");
  return import("@/lib/cloudinary");
}

describe("signUpload", () => {
  it("signs a fresh public id, the allowed formats and the timestamp the way Cloudinary checks them", async () => {
    const { signUpload } = await load();
    const signed = signUpload(MEMBER_ID, 1_780_000_000_999);
    expect(signed.timestamp).toBe(1_780_000_000);
    // Cloudinary's rule: sorted key=value pairs joined with &, then the secret, hashed with SHA-1.
    expect(signed.public_id).toMatch(
      /^cheap-eats\/places\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}_[0-9a-f]{32}$/,
    );
    const expected = createHash("sha1")
      .update(
        `allowed_formats=jpg,png,webp&public_id=${signed.public_id}&timestamp=1780000000s3cret`,
      )
      .digest("hex");
    expect(signed.signature).toBe(expected);
    const again = signUpload(MEMBER_ID, 1_780_000_000_999);
    expect(again.public_id).not.toBe(signed.public_id);
    expect(JSON.stringify(signed)).not.toContain("s3cret");
  });
});

describe("photoUrl", () => {
  it("builds the delivery address on this account's own upload path with a resize", async () => {
    const { photoUrl } = await load();
    expect(photoUrl("cheap-eats/places/abc")).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_1200/cheap-eats/places/abc",
    );
  });
});
