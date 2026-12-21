// @vitest-environment jsdom
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlacePreview } from "@/components/map/place-preview";
import type { MapPlace } from "@/lib/queries/places";
import { renderWithIntl } from "./render";

afterEach(cleanup);

// A sample place from lib/db/seed/places-south.ts, shaped as the map query returns it.
const pasarPetang: MapPlace = {
  id: "5eed0001-0000-4000-8000-000000000004",
  slug: "food-court-pasar-petang-denpasar",
  name: "Food Court Pasar Petang",
  lat: -8.6935,
  lng: 115.173,
  area: "Seminyak",
  category: "food_court",
  priceRange: "<20k",
  priceNotes:
    "Nasi jinggo 5rb\nSate ayam 10 tusuk 20rb\nMartabak telur 25rb\nEs campur 10rb",
  createdAt: new Date("2026-06-07T08:00:00Z"),
  rating: 4,
  reviewCount: 4,
  topTags: ["open_late", "outdoor_seating", "busy"],
};

function renderPreview(place: MapPlace, distance: string | null = null) {
  const onClose = vi.fn();
  const onShare = vi.fn();
  renderWithIntl(
    <PlacePreview
      place={place}
      distance={distance}
      onClose={onClose}
      onShare={onShare}
    />,
  );
  return { onClose, onShare };
}

const priceRows = () =>
  within(screen.getAllByRole("list")[0])
    .getAllByRole("listitem")
    .map((row) => row.textContent);

// The goal: a preview card on pin click that links to /places/[slug]; its content follows design 8.2, place mode.
describe("PlacePreview", () => {
  it("names the place with its category, area, distance and price tier", () => {
    renderPreview(pasarPetang, "1.2 km");
    expect(
      screen.getByRole("heading", { name: "Food Court Pasar Petang" }),
    ).toBeTruthy();
    expect(screen.getByText("Food court · Seminyak · 1.2 km")).toBeTruthy();
    expect(screen.getByText("Under Rp20K")).toBeTruthy();
  });

  it("shows three rows of the price board and links to the rest on the full page", () => {
    renderPreview(pasarPetang);
    expect(priceRows()).toEqual([
      "Nasi jinggo5rb",
      "Sate ayam 10 tusuk20rb",
      "Martabak telur25rb",
    ]);
    expect(
      screen.getByRole("link", { name: "+1 more" }).getAttribute("href"),
    ).toBe("/en/places/food-court-pasar-petang-denpasar");
  });

  it("lists the place's top tags", () => {
    renderPreview(pasarPetang);
    const tags = within(screen.getAllByRole("list")[1])
      .getAllByRole("listitem")
      .map((tag) => tag.textContent);
    expect(tags).toEqual(["Open late", "Outdoor seating", "Busy"]);
  });

  it("links to the place page and hands directions to a maps app at the place's coordinates", () => {
    renderPreview(pasarPetang);
    expect(
      screen.getByRole("link", { name: "View place" }).getAttribute("href"),
    ).toBe("/en/places/food-court-pasar-petang-denpasar");
    const directions = screen.getByRole("link", { name: "Directions" });
    expect(directions.getAttribute("href")).toBe(
      "https://www.google.com/maps/search/?api=1&query=-8.6935,115.173",
    );
    expect(directions.getAttribute("target")).toBe("_blank");
  });

  it("says so when a place has no reviews and no price list yet", () => {
    renderPreview({
      ...pasarPetang,
      priceNotes: null,
      rating: null,
      reviewCount: 0,
      topTags: [],
    });
    expect(screen.getByText("No reviews yet")).toBeTruthy();
    expect(screen.getByText("No price list yet.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /more/ })).toBeNull();
  });

  it("closes from the phone's X and the desktop's back link, and shares from its button", async () => {
    const user = userEvent.setup();
    const { onClose, onShare } = renderPreview(pasarPetang);
    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Back to the list" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(onShare).toHaveBeenCalledOnce();
  });
});
