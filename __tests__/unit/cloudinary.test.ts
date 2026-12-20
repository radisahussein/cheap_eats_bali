import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllEnvs());

async function load() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "demo");
  vi.stubEnv("CLOUDINARY_API_KEY", "123456");
  vi.stubEnv("CLOUDINARY_API_SECRET", "s3cret");
  return import("@/lib/cloudinary");
}

describe("signUpload", () => {
  it("signs the folder, allowed formats and timestamp the way Cloudinary checks them", async () => {
    const { signUpload } = await load();
    const signed = signUpload(1_780_000_000_999);
    expect(signed.timestamp).toBe(1_780_000_000);
    // Cloudinary's rule: sorted key=value pairs joined with &, then the secret, hashed with SHA-1.
    const expected = createHash("sha1")
      .update(
        "allowed_formats=jpg,png,webp&folder=cheap-eats/places&timestamp=1780000000s3cret",
      )
      .digest("hex");
    expect(signed.signature).toBe(expected);
    expect(JSON.stringify(signed)).not.toContain("s3cret");
  });
});

describe("isOwnUpload", () => {
  it("accepts this app's folder on this account's address only", async () => {
    const { isOwnUpload } = await load();
    const url = "https://res.cloudinary.com/demo/image/upload/v1/a.jpg";
    expect(isOwnUpload({ publicId: "cheap-eats/places/a", url })).toBe(true);
    expect(isOwnUpload({ publicId: "other/a", url })).toBe(false);
    expect(
      isOwnUpload({
        publicId: "cheap-eats/places/a",
        url: "https://res.cloudinary.com/other/image/upload/a.jpg",
      }),
    ).toBe(false);
  });
});
