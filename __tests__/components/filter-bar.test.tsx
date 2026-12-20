// @vitest-environment jsdom
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChipRow } from "@/components/map/chip-row";
import { PlaceFiltersProvider } from "@/components/map/filters-context";
import { renderWithIntl } from "./render";

const replace = vi.fn();
let search = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => search,
}));

afterEach(() => {
  cleanup();
  replace.mockClear();
});

// Areas as the sample data names them.
const AREAS = ["Canggu", "Seminyak", "Ubud"];

function FilterBar({ resultCount }: { resultCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <ChipRow
      areas={AREAS}
      resultCount={resultCount}
      open={open}
      onOpenChange={setOpen}
    />
  );
}

/** Renders the chips over a page whose address holds the given filters. */
function renderAt(query: string, resultCount = 30) {
  search = new URLSearchParams(query);
  renderWithIntl(
    <PlaceFiltersProvider>
      <FilterBar resultCount={resultCount} />
    </PlaceFiltersProvider>,
  );
  return userEvent.setup();
}

async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /^Filter/ }));
  return screen.getByRole("dialog", { name: "Filter" });
}

const lastAddress = () => replace.mock.lastCall?.[0];

// The goal: a filter bar kept in the URL so a filtered view can be shared; the controls follow design 8.3.
describe("the map's filter bar", () => {
  it("shows which price chips are on and adds a pressed one to the address", async () => {
    const user = renderAt("price=lt20k");
    const cheap = screen.getByRole("button", { name: "<20K" });
    const mid = screen.getByRole("button", { name: "20–50K" });
    expect(cheap.getAttribute("aria-pressed")).toBe("true");
    expect(mid.getAttribute("aria-pressed")).toBe("false");

    await user.click(mid);
    expect(replace).toHaveBeenCalledWith("/?price=lt20k,20-50k", {
      scroll: false,
    });
  });

  it("goes back to the plain map address when the last price chip is turned off", async () => {
    const user = renderAt("price=lt20k");
    await user.click(screen.getByRole("button", { name: "<20K" }));
    expect(lastAddress()).toBe("/");
  });

  it("tells how many filters inside the panel are on", () => {
    renderAt("price=lt20k&cat=warung,cafe&min=4");
    expect(
      screen.getByRole("button", { name: "Filter, 3 active" }),
    ).toBeTruthy();
  });

  it("marks the panel's chips that are on and the group they sit in", async () => {
    const user = renderAt("cat=warung&tag=open_late");
    const panel = await openPanel(user);
    expect(
      within(panel)
        .getByRole("button", { name: "Warung" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      within(panel)
        .getByRole("button", { name: "Café" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(within(panel).getByText("1 selected")).toBeTruthy();
  });

  it("writes each choice in the panel to the address", async () => {
    const user = renderAt("");
    const panel = await openPanel(user);

    await user.click(
      within(panel).getByRole("button", { name: "Street food" }),
    );
    expect(lastAddress()).toBe("/?cat=street_food");

    await user.selectOptions(
      within(panel).getByRole("combobox", { name: "Area" }),
      "Ubud",
    );
    expect(lastAddress()).toBe("/?area=Ubud");

    await user.click(within(panel).getByRole("radio", { name: "4.5+" }));
    expect(lastAddress()).toBe("/?min=4.5");

    await user.click(within(panel).getByRole("button", { name: "Balinese" }));
    expect(lastAddress()).toBe("/?cuisine=bali");
  });

  it("clears the panel's filters but keeps the search and the price chips", async () => {
    const user = renderAt(
      "q=babi+guling&price=lt20k&cat=warung&min=4&cuisine=bali&tag=open_late",
    );
    const panel = await openPanel(user);
    await user.click(within(panel).getByRole("button", { name: "Clear all" }));
    expect(lastAddress()).toBe("/?q=babi+guling&price=lt20k");
  });

  it("counts the matching places on the button that closes the panel", async () => {
    const user = renderAt("cat=warung", 1);
    const panel = await openPanel(user);
    await user.click(
      within(panel).getByRole("button", { name: "Show 1 place" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
