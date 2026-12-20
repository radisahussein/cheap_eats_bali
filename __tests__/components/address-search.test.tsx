// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddressSearch } from "@/components/submit/address-search";
// A real Nominatim answer (data © OpenStreetMap contributors, ODbL).
import pasarBadung from "../fixtures/nominatim-pasar-badung.json";
import { renderWithIntl } from "./render";

const GEOCODER = "https://nominatim.openstreetmap.org/search";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function answer(response: Response) {
  const fetch = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function search(text: string, locale: "en" | "id" = "en") {
  const onPick = vi.fn();
  renderWithIntl(
    <AddressSearch geocoderUrl={GEOCODER} onPick={onPick} />,
    locale,
  );
  const user = userEvent.setup();
  await user.type(screen.getByRole("searchbox"), `${text}{Enter}`);
  return { onPick, user };
}

// The spec: the submit step lets people search an address instead of dropping the pin by hand.
describe("AddressSearch", () => {
  it("lists what it finds and moves the map to the one picked", async () => {
    const fetch = answer(Response.json(pasarBadung));
    const { onPick, user } = await search("Pasar Badung");

    expect(fetch).toHaveBeenCalledOnce();
    await user.click(
      await screen.findByRole("button", { name: /^Pasar Badung/ }),
    );
    expect(onPick).toHaveBeenCalledWith({ lat: -8.6565446, lng: 115.2124325 });
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("says when nothing in Bali matches, in the visitor's language", async () => {
    answer(Response.json([]));
    await search("Warung Tidak Ada", "id");

    expect(
      await screen.findByText(
        "Tidak ada yang cocok dengan “Warung Tidak Ada” di Bali. Coba nama lain, atau geser peta.",
      ),
    ).toBeTruthy();
  });

  it("tells people to move the map themselves when the geocoder fails", async () => {
    answer(new Response("Too many requests", { status: 429 }));
    await search("Pasar Badung");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Search isn't working right now. Move the map yourself.",
    );
  });
});
