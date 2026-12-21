import { describe, expect, it } from "vitest";
import { CLOUDINARY_FOLDER } from "@/lib/constants";
import { flagSchema } from "@/lib/validations/flag";
import {
  failedFields,
  placeSchema,
  placeTagSchema,
  submitPlaceSchema,
} from "@/lib/validations/place";
import { reactionSchema, reviewSchema } from "@/lib/validations/review";

const place = {
  name: "Warung Enak",
  description: "Good local warung with sambal matah",
  lat: -8.65,
  lng: 115.14,
  area: "Canggu",
  category: "warung",
  priceRange: "<20k",
};
const uuid = "5eed0001-0000-4000-8000-000000000001";

describe("placeSchema", () => {
  it("accepts a warung in Canggu", () => {
    expect(placeSchema.safeParse(place).success).toBe(true);
  });

  it("rejects coordinates far from Bali", () => {
    expect(placeSchema.safeParse({ ...place, lat: 40, lng: 74 }).success).toBe(
      false,
    );
  });

  it("rejects Banyuwangi in East Java, just across the strait", () => {
    const banyuwangi = { ...place, lat: -8.21, lng: 114.37 };
    expect(placeSchema.safeParse(banyuwangi).success).toBe(false);
  });

  it("rejects a name that is only spaces and trims the rest", () => {
    expect(placeSchema.safeParse({ ...place, name: "  " }).success).toBe(false);
    const parsed = placeSchema.parse({ ...place, name: "  Warung Enak " });
    expect(parsed.name).toBe("Warung Enak");
  });

  it("rejects an oversized or blank cuisine tag", () => {
    const huge = { ...place, cuisineTags: ["x".repeat(100_000)] };
    expect(placeSchema.safeParse(huge).success).toBe(false);
    const blankTag = { ...place, cuisineTags: [" "] };
    expect(placeSchema.safeParse(blankTag).success).toBe(false);
  });
});

describe("submitPlaceSchema", () => {
  const photo = {
    publicId:
      "cheap-eats/places/6f1c2f0e-8f0a-4c43-9f64-0b2f4f0d4a11_9b2e64c1d07f43a8e5b16c2d9f08a7e3",
  };

  it("accepts a known area, known cuisines and up to five photos", () => {
    const photos = Array.from({ length: 5 }, () => photo);
    const input = { ...place, cuisineTags: ["bali", "ayam"], photos };
    expect(submitPlaceSchema.safeParse(input).success).toBe(true);
    expect(
      submitPlaceSchema.safeParse({ ...input, photos: [...photos, photo] })
        .success,
    ).toBe(false);
  });

  it("rejects an area or cuisine the app does not list, and a photo id this app never signed", () => {
    expect(
      submitPlaceSchema.safeParse({ ...place, area: "Jakarta" }).success,
    ).toBe(false);
    expect(
      submitPlaceSchema.safeParse({ ...place, cuisineTags: ["pizza"] }).success,
    ).toBe(false);
    const fetched = { publicId: "image/fetch/https://example.com/x.jpg" };
    expect(
      submitPlaceSchema.safeParse({ ...place, photos: [fetched] }).success,
    ).toBe(false);
  });

  it("names failed fields in form order, with both coordinates as one location", () => {
    const result = submitPlaceSchema.safeParse({
      ...place,
      lat: 1,
      lng: 1,
      description: "short",
      name: "",
      priceRange: "free",
    });
    if (result.success) throw new Error("should fail");
    expect(failedFields(result.error)).toEqual([
      "location",
      "name",
      "priceRange",
      "description",
    ]);
  });
});

describe("placeTagSchema", () => {
  it("accepts a known tag and rejects an invented one", () => {
    expect(
      placeTagSchema.safeParse({ placeId: uuid, tag: "cash_only" }).success,
    ).toBe(true);
    expect(
      placeTagSchema.safeParse({ placeId: uuid, tag: "cheap" }).success,
    ).toBe(false);
  });
});

describe("reviewSchema", () => {
  const review = { placeId: uuid, rating: 4 };

  it("accepts a 4-star review", () => {
    expect(reviewSchema.safeParse(review).success).toBe(true);
  });

  it("rejects ratings outside 1 to 5 and fractional ratings", () => {
    for (const rating of [0, 6, 3.6]) {
      expect(reviewSchema.safeParse({ ...review, rating }).success).toBe(false);
    }
  });

  it("rejects a place id that is not a uuid", () => {
    expect(reviewSchema.safeParse({ ...review, placeId: "abc" }).success).toBe(
      false,
    );
  });

  // The spec: reviews take optional photos, uploaded the same signed way as a place's.
  it("takes up to five photos this app signed, and no others", () => {
    const photo = (n: number) => ({
      publicId: `${CLOUDINARY_FOLDER}/5eed0001-0000-4000-8000-00000000000${n}_9b2e64c1d07f43a8e5b16c2d9f08a7e3`,
    });
    const five = [1, 2, 3, 4, 5].map(photo);
    expect(reviewSchema.safeParse({ ...review, photos: five }).success).toBe(
      true,
    );
    expect(
      reviewSchema.safeParse({ ...review, photos: [...five, photo(6)] })
        .success,
    ).toBe(false);
    expect(
      reviewSchema.safeParse({
        ...review,
        photos: [{ publicId: "someone-else/x.jpg" }],
      }).success,
    ).toBe(false);
  });
});

describe("reactionSchema", () => {
  it("accepts only the six reactions", () => {
    expect(
      reactionSchema.safeParse({ placeId: uuid, emoji: "🔥" }).success,
    ).toBe(true);
    expect(
      reactionSchema.safeParse({ placeId: uuid, emoji: "🍕" }).success,
    ).toBe(false);
  });
});

describe("flagSchema", () => {
  it("rejects a reason that is only spaces", () => {
    const flag = { targetType: "place", targetId: uuid, reason: "     " };
    expect(flagSchema.safeParse(flag).success).toBe(false);
    expect(
      flagSchema.safeParse({ ...flag, reason: "Closed for good" }).success,
    ).toBe(true);
  });
});
