// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlaceForm } from "@/components/submit/place-form";
import { renderWithIntl } from "./render";

const push = vi.fn();
const submitPlace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/actions/places", () => ({
  submitPlace: (input: unknown) => submitPlace(input),
  signPhotoUpload: vi.fn(),
}));
vi.mock("@/components/place/mini-map", () => ({ MiniMap: () => null }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const canggu = { lat: -8.6481, lng: 115.1385 };

function renderForm(photosEnabled = false) {
  renderWithIntl(
    <PlaceForm
      point={canggu}
      tileUrl="https://tile.example/{z}/{x}/{y}.png"
      attribution=""
      photosEnabled={photosEnabled}
      onChangePoint={vi.fn()}
    />,
  );
  return userEvent.setup();
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Place name/), "Warung Nasi Ibu Made");
  await user.click(screen.getByRole("button", { name: "Warung" }));
  await user.selectOptions(screen.getByLabelText(/Area/), "Canggu");
  await user.click(screen.getByRole("button", { name: "Under Rp20K" }));
  await user.type(
    screen.getByLabelText("Price list"),
    "Nasi campur ayam 15rb\nEs teh 4rb",
  );
  await user.click(screen.getByRole("button", { name: "Balinese" }));
  await user.type(
    screen.getByLabelText(/Description/),
    "Nasi campur dengan sambal matah, ramai saat makan siang.",
  );
}

// The goal: Zod on the client; a form that keeps the person's input and says what to fix.
describe("PlaceForm", () => {
  it("lists every missing field, links to it, focuses the summary and sends nothing", async () => {
    const user = renderForm();
    await user.type(screen.getByLabelText(/Place name/), "x");
    await user.click(screen.getByRole("button", { name: "Add this place" }));

    const summary = screen.getByRole("alert");
    await waitFor(() => expect(document.activeElement).toBe(summary));
    const links = Array.from(summary.querySelectorAll("a")).map((a) => [
      a.textContent,
      a.getAttribute("href"),
    ]);
    expect(links).toEqual([
      ["Enter the place's name, 2 to 100 characters.", "#field-name"],
      ["Choose a type.", "#field-category"],
      ["Choose an area.", "#field-area"],
      ["Choose a price per person.", "#field-priceRange"],
      ["Write 10 to 1000 characters about the place.", "#field-description"],
    ]);
    const name = screen.getByLabelText<HTMLInputElement>(/Place name/);
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(name.value).toBe("x");
    expect(submitPlace).not.toHaveBeenCalled();
  });

  it("sends the trimmed place with its spot and opens the new page", async () => {
    submitPlace.mockResolvedValue({ success: true, data: { id: "abc" } });
    const user = renderForm();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Add this place" }));

    expect(submitPlace).toHaveBeenCalledWith({
      name: "Warung Nasi Ibu Made",
      category: "warung",
      area: "Canggu",
      priceRange: "<20k",
      priceNotes: "Nasi campur ayam 15rb\nEs teh 4rb",
      cuisineTags: ["bali"],
      description: "Nasi campur dengan sambal matah, ramai saat makan siang.",
      ...canggu,
      photos: [],
    });
    expect(push).toHaveBeenCalledWith("/places/abc?added=1");
  });

  it("keeps the input and says so when the request fails", async () => {
    submitPlace.mockRejectedValue(new Error("offline"));
    const user = renderForm();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Add this place" }));

    await screen.findByText(
      "Couldn't send. Your answers are still here, try again.",
    );
    expect(screen.getByLabelText<HTMLInputElement>(/Place name/).value).toBe(
      "Warung Nasi Ibu Made",
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("puts a field error the server found next to its field", async () => {
    submitPlace.mockResolvedValue({
      success: false,
      error: "Some fields are not valid.",
      fields: ["area"],
    });
    const user = renderForm();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Add this place" }));

    expect(await screen.findAllByText("Choose an area.")).toHaveLength(2);
    expect(screen.getByLabelText(/Area/).getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("allows five cuisines at most", async () => {
    const user = renderForm();
    const chips = [
      "Balinese",
      "Javanese",
      "Padang",
      "Sundanese",
      "Seafood",
      "Sate",
    ];
    for (const name of chips) {
      await user.click(screen.getByRole("button", { name }));
    }
    const pressed = screen
      .getAllByRole("button", { pressed: true })
      .map((b) => b.textContent);
    expect(pressed).toEqual(chips.slice(0, 5));
  });

  // The critique: visitors were told "Photo upload isn't set up on this copy."; the field is simply left out.
  it("leaves the photo field out when Cloudinary is not set up, and offers it when it is", () => {
    renderForm(false);
    expect(screen.queryByRole("group", { name: "Photos" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add photo" })).toBeNull();
    cleanup();
    renderForm(true);
    screen.getByRole("button", { name: "Add photo" });
  });
});
