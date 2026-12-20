// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { PhotoStrip } from "@/components/place/photo-strip";
import { ReviewPhotos } from "@/components/place/review-photos";
import { renderWithIntl } from "./render";

afterEach(cleanup);

// Addresses the way lib/cloudinary.ts builds them for a cloud named cheap-eats-demo.
const photo = (publicId: string) =>
  `https://res.cloudinary.com/cheap-eats-demo/image/upload/f_auto,q_auto,c_limit,w_1200/cheap-eats-bali/${publicId}`;
const urls = [
  photo("6c1f7a52-3b9e-4d2a-8f10-5e7c9b2d4a61"),
  photo("a93e0d47-1c5b-4f86-b2e9-7d4c1a8f3e05"),
  photo("2f8b6c19-e4a7-4d03-9c5e-81b0d6f2a7c4"),
];

// The spec: a place page shows its photos, and reviews carry photos too; either opens full size.
describe("photos", () => {
  it("opens a place photo full size from the strip, and Escape closes it", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <PhotoStrip
        name="Warung Nasi Sambal Kebun"
        photos={urls.map((url, i) => ({ id: String(i), url }))}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open photo 2 of 3" }));

    const viewer = screen.getByRole("dialog", {
      name: "Photos of Warung Nasi Sambal Kebun",
    });
    expect(
      viewer.querySelector("img")?.getAttribute("src"),
      "the viewer shows the second photo",
    ).toBe(urls[1]);
    expect(viewer.querySelector("img")?.getAttribute("alt")).toBe(
      "Photo 2 of Warung Nasi Sambal Kebun",
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens a review's photo full size, and the close button ends it", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ReviewPhotos urls={urls.slice(0, 2)} />, "id");
    await user.click(
      screen.getByRole("button", { name: "Foto 2 dari 2 di ulasan ini" }),
    );

    const viewer = screen.getByRole("dialog", { name: "Foto di ulasan ini" });
    expect(viewer.querySelector("img")?.getAttribute("src")).toBe(urls[1]);
    await user.click(screen.getByRole("button", { name: "Tutup foto" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  // The speed round: a review's 72 px tiles must not each download the 1200 px photo.
  it("shows a review's photos as small squares, and the full photo only in the viewer", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ReviewPhotos urls={urls.slice(0, 1)} />);
    const tile = screen.getByRole("img", {
      name: "Photo 1 of 1 in this review",
    });
    expect(tile.getAttribute("src")).toBe(
      "https://res.cloudinary.com/cheap-eats-demo/image/upload/f_auto,q_auto,c_limit,w_1200/c_fill,w_216,h_216/cheap-eats-bali/6c1f7a52-3b9e-4d2a-8f10-5e7c9b2d4a61",
    );

    await user.click(tile);
    const viewer = screen.getByRole("dialog", {
      name: "Photos in this review",
    });
    expect(viewer.querySelector("img")?.getAttribute("src")).toBe(urls[0]);
  });
});
