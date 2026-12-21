// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ReviewButton, ReviewForm } from "@/components/place/review-form";
import { CLOUDINARY_FOLDER } from "@/lib/constants";
import { renderWithIntl } from "./render";

const submitReview = vi.fn();
const uploadPhoto = vi.fn();
vi.mock("@/i18n/navigation", async (original) => ({
  ...(await original<typeof import("@/i18n/navigation")>()),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/actions/reviews", () => ({
  submitReview: (input: unknown) => submitReview(input),
}));
vi.mock("@/lib/actions/places", () => ({ signPhotoUpload: vi.fn() }));
vi.mock("@/lib/upload-photo", async (original) => ({
  ...(await original<typeof import("@/lib/upload-photo")>()),
  uploadPhoto: (file: File) => uploadPhoto(file),
}));

beforeAll(() => {
  // jsdom has no object URLs; the field only needs a string to preview.
  URL.createObjectURL = () => "blob:preview";
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const placeId = "5eed0001-0000-4000-8000-000000000001";
const uploaded = {
  publicId: `${CLOUDINARY_FOLDER}/0b6f3c2e-4d1a-4f7e-9a51-2c8d7e6f1a90`,
};

function openForm(photosEnabled: boolean) {
  const { container } = renderWithIntl(
    <>
      <ReviewButton placeId={placeId} signedIn className="" />
      <ReviewForm placeId={placeId} photosEnabled={photosEnabled} />
    </>,
  );
  const user = userEvent.setup();
  return { container, user };
}

// The spec: a review takes optional photos next to its stars, emoji and text.
describe("ReviewForm photos", () => {
  it("uploads a chosen photo and posts it with the review", async () => {
    uploadPhoto.mockResolvedValue(uploaded);
    submitReview.mockResolvedValue({ success: true, data: { id: "r" } });
    const { container, user } = openForm(true);
    await user.click(screen.getByRole("button", { name: "Write a review" }));

    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("The form needs a photo input");
    const file = new File(["jpeg"], "nasi-campur.jpg", { type: "image/jpeg" });
    await user.upload(input, file);
    await waitFor(() => expect(uploadPhoto).toHaveBeenCalledWith(file));
    await user.click(screen.getByRole("radio", { name: "4 stars" }));
    await user.click(screen.getByRole("button", { name: "Post review" }));

    await waitFor(() =>
      expect(submitReview).toHaveBeenCalledWith(
        expect.objectContaining({ placeId, rating: 4, photos: [uploaded] }),
      ),
    );
  });

  // The critique: visitors were told "Photo upload isn't set up on this copy."; the field is simply left out.
  it("leaves the photo field out when this copy has no Cloudinary", async () => {
    const { container, user } = openForm(false);
    await user.click(screen.getByRole("button", { name: "Write a review" }));
    expect(screen.queryByRole("group", { name: "Photos" })).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });
});

// The critique: "Choose a rating." showed by the Post button, far below the stars, and focus stayed on the button.
describe("ReviewForm rating", () => {
  it("says a rating is missing under the stars, moves focus to them, and drops the message once one is chosen", async () => {
    const { user } = openForm(false);
    await user.click(screen.getByRole("button", { name: "Write a review" }));
    await user.click(screen.getByRole("button", { name: "Post review" }));

    expect(submitReview).not.toHaveBeenCalled();
    const stars = screen.getByRole("radiogroup", { name: "Rating" });
    expect(document.activeElement).toBe(
      screen.getByRole("radio", { name: "1 star" }),
    );
    const note = document.getElementById(
      stars.getAttribute("aria-describedby") ?? "",
    );
    expect(note?.textContent).toBe("Choose a rating.");
    expect(stars.parentElement?.contains(note)).toBe(true);

    await user.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(screen.queryByText("Choose a rating.")).toBeNull();
  });
});

// The spec: a review takes up to three emoji tags.
describe("ReviewForm emoji", () => {
  it("keeps three emoji at most, and a fourth press changes nothing", async () => {
    submitReview.mockResolvedValue({ success: true, data: { id: "r" } });
    const { user } = openForm(false);
    await user.click(screen.getByRole("button", { name: "Write a review" }));
    for (const name of ["Fire", "Worth it", "Big portions", "Meh"]) {
      await user.click(screen.getByRole("button", { name }));
    }
    expect(
      screen.getByRole("button", { name: "Meh" }).getAttribute("aria-pressed"),
    ).toBe("false");
    await user.click(screen.getByRole("radio", { name: "5 stars" }));
    await user.click(screen.getByRole("button", { name: "Post review" }));

    await waitFor(() =>
      expect(submitReview).toHaveBeenCalledWith(
        expect.objectContaining({ emojiTags: ["🔥", "💯", "🍽️"] }),
      ),
    );
  });
});
