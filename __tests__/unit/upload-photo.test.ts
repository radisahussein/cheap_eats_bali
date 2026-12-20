import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/actions/places", () => ({
  signPhotoUpload: async () => ({
    success: true,
    data: {
      cloudName: "demo",
      apiKey: "123456",
      timestamp: 1_780_000_000,
      public_id: "cheap-eats/places/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11",
      allowed_formats: "jpg,png,webp",
      signature: "a".repeat(40),
    },
  }),
}));

class FakeRequest {
  static last: FakeRequest;
  upload: { onprogress?: (e: unknown) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  status = 200;
  responseText = "";
  url = "";
  body?: FormData;
  constructor() {
    FakeRequest.last = this;
  }
  open(_method: string, url: string) {
    this.url = url;
  }
  send(body: FormData) {
    this.body = body;
  }
}

afterEach(() => vi.unstubAllGlobals());

// The goal: photos upload straight to Cloudinary with server-signed parameters.
describe("uploadPhoto", () => {
  it("posts the file with the signed fields and resolves with the stored photo", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeRequest);
    const { uploadPhoto } = await import("@/lib/upload-photo");
    const progress = vi.fn();
    const done = uploadPhoto(
      new File(["x"], "nasi.jpg", { type: "image/jpeg" }),
      progress,
    );
    await vi.waitFor(() => expect(FakeRequest.last?.body).toBeDefined());
    const request = FakeRequest.last;
    expect(request.url).toBe(
      "https://api.cloudinary.com/v1_1/demo/image/upload",
    );
    expect(Object.fromEntries(request.body?.entries() ?? [])).toMatchObject({
      api_key: "123456",
      timestamp: "1780000000",
      public_id: "cheap-eats/places/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11",
      allowed_formats: "jpg,png,webp",
      signature: "a".repeat(40),
    });
    request.upload.onprogress?.({
      lengthComputable: true,
      loaded: 1,
      total: 4,
    });
    expect(progress).toHaveBeenCalledWith(0.25);
    request.responseText = JSON.stringify({
      public_id: "cheap-eats/places/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11",
      secure_url: "https://res.cloudinary.com/demo/image/upload/nasi.jpg",
    });
    request.onload?.();
    expect(await done).toEqual({
      publicId: "cheap-eats/places/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11",
    });
  });

  it("rejects when Cloudinary answers with an error", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeRequest);
    const { uploadPhoto } = await import("@/lib/upload-photo");
    const done = uploadPhoto(
      new File(["x"], "a.jpg", { type: "image/jpeg" }),
      () => {},
    );
    await vi.waitFor(() => expect(FakeRequest.last?.body).toBeDefined());
    FakeRequest.last.status = 400;
    FakeRequest.last.responseText = JSON.stringify({
      error: { message: "bad" },
    });
    FakeRequest.last.onload?.();
    await expect(done).rejects.toThrow("Upload failed.");
  });

  it("accepts JPG, PNG and WebP up to 5 MB only", async () => {
    const { isUploadable } = await import("@/lib/upload-photo");
    const file = (type: string, size = 10) =>
      new File([new Uint8Array(size)], "p", { type });
    expect(isUploadable(file("image/webp"))).toBe(true);
    expect(isUploadable(file("image/gif"))).toBe(false);
    expect(isUploadable(file("image/png", 5 * 1024 * 1024 + 1))).toBe(false);
  });
});
