import { beforeEach, describe, expect, it, vi } from "vitest";
import { CLOUDINARY_FOLDER, DEMO_USER_COOKIE } from "@/lib/constants";
import { buildSeed } from "@/lib/db/seed";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const [member, otherMember] = buildSeed().users.filter(
  (u) => u.role === "user",
);
if (!otherMember) throw new Error("The seed needs two members");

const CLOUDINARY = {
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "demo",
  CLOUDINARY_API_KEY: "123456",
  CLOUDINARY_API_SECRET: "secret",
};

// The goal: a signed-in person adds a place that goes live at once, validated on the server.
const input = {
  name: "  Warung Nasi Ibu Made  ",
  description: "Nasi campur dengan sambal matah, ramai saat makan siang.",
  lat: -8.6481,
  lng: 115.1385,
  area: "Canggu",
  category: "warung",
  priceRange: "<20k",
  priceNotes: "Nasi campur ayam 15rb\nEs teh 4rb",
  cuisineTags: ["bali", "ayam"],
};

async function load(env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return {
    actions: await import("@/lib/actions/places"),
    detail: await import("@/lib/queries/place-detail"),
    list: await import("@/lib/queries/places"),
    filters: await import("@/lib/validations/place-filters"),
  };
}

beforeEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

describe("submitPlace", () => {
  it("sends a signed-out person to sign in and writes nothing", async () => {
    const { actions, list, filters } = await load();
    const before = (await list.listPlaces(filters.NO_FILTERS)).length;
    await expect(actions.submitPlace(input)).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;.*;\/en\/sign-in;/),
    });
    expect(await list.listPlaces(filters.NO_FILTERS)).toHaveLength(before);
  });

  it("writes the place live under the signed-in person, with the name trimmed", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const { actions, detail, list, filters } = await load();
    const result = await actions.submitPlace(input);
    if (!result.success) throw new Error(result.error);
    const place = await detail.getPlaceDetail(result.data.id);
    expect(place).toMatchObject({
      name: "Warung Nasi Ibu Made",
      status: "active",
      priceNotes: "Nasi campur ayam 15rb\nEs teh 4rb",
      cuisineTags: ["bali", "ayam"],
      photos: [],
    });
    expect(place?.submitter?.username).toBe(member.username);
    const onMap = await list.listPlaces(filters.NO_FILTERS);
    expect(onMap.map((p) => p.id)).toContain(result.data.id);
  });

  it("names every invalid field and writes nothing for a pin outside Bali", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const { actions, list, filters } = await load();
    const before = (await list.listPlaces(filters.NO_FILTERS)).length;
    const result = await actions.submitPlace({
      ...input,
      lat: -6.2,
      lng: 106.8,
      name: "x",
      description: "short",
      area: "Jakarta",
    });
    expect(result).toMatchObject({
      success: false,
      fields: ["location", "name", "area", "description"],
    });
    expect(await list.listPlaces(filters.NO_FILTERS)).toHaveLength(before);
  });

  it("builds photo addresses on the server and refuses ids this app did not sign", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const on = await load(CLOUDINARY);
    const signed = await on.actions.signPhotoUpload();
    if (!signed.success) throw new Error(signed.error);
    const photo = { publicId: signed.data.public_id };
    for (const publicId of [
      "other-folder/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11",
      `${CLOUDINARY_FOLDER}/abc`,
      `${CLOUDINARY_FOLDER}/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11`,
      `${CLOUDINARY_FOLDER}/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11_${"0".repeat(32)}`,
      "image/fetch/https://example.com/x.jpg",
    ]) {
      expect(
        await on.actions.submitPlace({ ...input, photos: [{ publicId }] }),
      ).toMatchObject({ success: false });
    }
    // A url the browser sends is ignored; the stored address is built from the id.
    const saved = await on.actions.submitPlace({
      ...input,
      photos: [{ ...photo, url: "https://evil.example/x.jpg" }],
    });
    if (!saved.success) throw new Error(saved.error);
    const place = await on.detail.getPlaceDetail(saved.data.id);
    expect(place?.photos.map((p) => p.url)).toEqual([
      `https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_1200/${photo.publicId}`,
    ]);

    // load() keeps the variables an earlier load set.
    vi.unstubAllEnvs();
    const off = await load();
    expect(
      await off.actions.submitPlace({ ...input, photos: [photo] }),
    ).toMatchObject({ success: false });
  });

  it("refuses a photo another member uploaded", async () => {
    // Security pass: a photo's id is signed for the person who uploads it, so nobody attaches someone else's photo.
    const { actions } = await load(CLOUDINARY);
    jar.set(DEMO_USER_COOKIE, otherMember.id);
    const signed = await actions.signPhotoUpload();
    if (!signed.success) throw new Error(signed.error);
    const photos = [{ publicId: signed.data.public_id }];

    jar.set(DEMO_USER_COOKIE, member.id);
    expect(await actions.submitPlace({ ...input, photos })).toMatchObject({
      success: false,
    });
    jar.set(DEMO_USER_COOKIE, otherMember.id);
    expect(await actions.submitPlace({ ...input, photos })).toMatchObject({
      success: true,
    });
  });
});

describe("signPhotoUpload", () => {
  it("signs for a signed-in person only when Cloudinary is set up", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const off = await load();
    expect(await off.actions.signPhotoUpload()).toMatchObject({
      success: false,
    });
    const on = await load(CLOUDINARY);
    const result = await on.actions.signPhotoUpload();
    if (!result.success) throw new Error(result.error);
    expect(result.data).toMatchObject({
      cloudName: "demo",
      apiKey: "123456",
    });
    expect(result.data.public_id).toMatch(
      new RegExp(`^${CLOUDINARY_FOLDER}/[0-9a-f-]{36}_[0-9a-f]{32}$`),
    );
    expect(result.data.signature).toMatch(/^[0-9a-f]{40}$/);
    jar.clear();
    await expect(on.actions.signPhotoUpload()).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT/),
    });
  });
});

// Growth plan: a readable place address such as /id/places/warung-name-canggu, with the old id address redirecting.
describe("place addresses", () => {
  it("names a new place after its name and area, and numbers a second place with the same name", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const { actions, detail } = await load();
    const first = await actions.submitPlace({
      ...input,
      name: "Warung Kembar",
    });
    const second = await actions.submitPlace({
      ...input,
      name: "Warung Kembar",
    });
    if (!first.success || !second.success) throw new Error("not saved");
    expect(first.data.slug).toBe("warung-kembar-canggu");
    expect(second.data.slug).toBe("warung-kembar-canggu-2");
    expect(await detail.findPlaceByRef("warung-kembar-canggu-2")).toEqual({
      id: second.data.id,
      slug: "warung-kembar-canggu-2",
    });
  });

  it("finds a place from its old id address too, which is how the old address knows where to redirect", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const { actions, detail } = await load();
    const saved = await actions.submitPlace({ ...input, name: "Warung Lama" });
    if (!saved.success) throw new Error("not saved");
    expect(await detail.findPlaceByRef(saved.data.id)).toEqual({
      id: saved.data.id,
      slug: saved.data.slug,
    });
    expect(await detail.findPlaceByRef("no-such-place")).toBeNull();
    expect(
      await detail.findPlaceByRef("00000000-0000-4000-8000-000000000000"),
    ).toBeNull();
  });
});

// Growth plan: place_added is sent from the server, so a visitor's browser cannot skip or forge it.
describe("place_added", () => {
  it("goes to PostHog with the place and its area once the place is saved, and nowhere without a key", async () => {
    jar.set(DEMO_USER_COOKIE, member.id);
    const sent = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", sent);
    const off = await load();
    await off.actions.submitPlace({ ...input, name: "Warung Tanpa Kunci" });
    expect(sent).not.toHaveBeenCalled();

    const on = await load({
      NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
      NEXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com",
    });
    const saved = await on.actions.submitPlace({
      ...input,
      name: "Warung Berkunci",
    });
    if (!saved.success) throw new Error("not saved");
    expect(sent).toHaveBeenCalledTimes(1);
    const [url, init] = sent.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe("https://eu.i.posthog.com/capture/");
    expect(JSON.parse(String(init.body))).toEqual({
      api_key: "phc_test",
      event: "place_added",
      distinct_id: expect.not.stringContaining(member.id),
      properties: {
        place_id: saved.data.id,
        area: "Canggu",
        $process_person_profile: false,
      },
    });
    vi.unstubAllGlobals();
  });
});
