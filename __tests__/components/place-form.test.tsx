// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlaceForm } from "@/components/submit/place-form";
import { renderWithIntl } from "./render";

const push = vi.fn();
const submitPlace = vi.fn();
vi.mock("@/i18n/navigation", async (original) => ({
  ...(await original<typeof import("@/i18n/navigation")>()),
  useRouter: () => ({ push }),
}));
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
      ["Choose a price per person.", "#field-priceRange"],
      ["Write 10 to 1000 characters about the place.", "#field-description"],
    ]);
    const name = screen.getByLabelText<HTMLInputElement>(/Place name/);
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(name.value).toBe("x");
    expect(submitPlace).not.toHaveBeenCalled();
  });

  it("sends the trimmed place with its spot and opens the new page", async () => {
    submitPlace.mockResolvedValue({
      success: true,
      data: { id: "abc", slug: "warung-abc-canggu" },
    });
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
    expect(push).toHaveBeenCalledWith("/places/warung-abc-canggu?added=1");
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

  // The first round's final check: a field's message stayed until the next submit, even once the field was fixed.
  it("drops a field's message as soon as its answer is valid, and keeps it while it is not", async () => {
    const user = renderForm();
    await user.click(screen.getByRole("button", { name: "Add this place" }));
    const summary = screen.getByRole("alert");
    const name = screen.getByLabelText<HTMLInputElement>(/Place name/);

    await user.type(name, "W");
    expect(summary.textContent).toContain("Enter the place's name");
    expect(name.getAttribute("aria-invalid")).toBe("true");
    await user.type(name, "arung Nasi Ibu Made");
    expect(summary.textContent).not.toContain("Enter the place's name");
    expect(name.getAttribute("aria-invalid")).toBe("false");

    await user.click(screen.getByRole("button", { name: "Warung" }));
    expect(summary.textContent).not.toContain("Choose a type.");
    expect(summary.textContent).toContain("Choose a price per person.");
  });

  // Design critique: the pin already says where the place is, so the area starts as the one nearest it.
  it("starts on the area nearest the pin, follows a moved pin, and keeps the person's own pick", async () => {
    const ubud = { lat: -8.5069, lng: 115.2625 };
    const sanur = { lat: -8.6879, lng: 115.2607 };
    const form = (point: typeof canggu) => (
      <PlaceForm
        point={point}
        tileUrl="https://tile.example/{z}/{x}/{y}.png"
        attribution=""
        photosEnabled={false}
        onChangePoint={vi.fn()}
      />
    );
    const { rerender } = renderWithIntl(form(canggu));
    const area = () => screen.getByLabelText<HTMLSelectElement>(/Area/).value;
    expect(area()).toBe("Canggu");
    rerender(form(ubud));
    expect(area()).toBe("Ubud");
    await userEvent
      .setup()
      .selectOptions(screen.getByLabelText(/Area/), "Gianyar");
    rerender(form(sanur));
    expect(area()).toBe("Gianyar");
  });

  // The first round's final check: the counters read "57/1000" here and "35 of 2000" on reviews.
  it("counts the description as the review form does", async () => {
    const user = renderForm();
    await user.type(
      screen.getByLabelText(/Description/),
      "Nasi campur rumahan dengan sambal matah yang diulek tiap pagi.",
    );
    expect(screen.getByText("62 of 1000")).toBeTruthy();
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
