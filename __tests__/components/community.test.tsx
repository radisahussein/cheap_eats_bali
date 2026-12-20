// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RatingInput } from "@/components/place/rating-input";
import { ReactionsBar } from "@/components/place/reactions-bar";
import { ReportButton } from "@/components/place/report";
import { TagSection } from "@/components/place/tag-section";
import { renderWithIntl } from "./render";

const toggleReaction = vi.fn();
vi.mock("@/lib/actions/reactions", () => ({
  toggleReaction: (input: unknown) => toggleReaction(input),
}));

const submitFlag = vi.fn();
vi.mock("@/lib/actions/flags", () => ({
  submitFlag: (input: unknown) => submitFlag(input),
}));

const toggleTag = vi.fn();
vi.mock("@/lib/actions/tags", () => ({
  toggleTag: (input: unknown) => toggleTag(input),
}));

afterEach(() => {
  cleanup();
  toggleReaction.mockReset();
  submitFlag.mockReset();
  toggleTag.mockReset();
});

const placeId = "5eed0002-0000-4000-8000-000000000001";

// The design: a radiogroup of five star buttons labelled "3 stars", moved with the arrow keys.
describe("RatingInput", () => {
  it("chooses a star by click", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<RatingInput value={0} onChange={onChange} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    await user.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(onChange).toHaveBeenLastCalledWith(3);
  });

  it("marks the chosen star and moves the choice with the arrow keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<RatingInput value={3} onChange={onChange} />);
    const chosen = screen.getByRole("radio", { name: "3 stars" });
    expect(chosen.getAttribute("aria-checked")).toBe("true");
    chosen.focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith(4);
    // Focus followed to the 4-star button, so the next arrow steps back from there.
    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith(3);
  });
});

// The goal: reactions feel instant (optimistic) and roll back when saving fails.
describe("ReactionsBar", () => {
  const bar = () => (
    <ReactionsBar
      placeId={placeId}
      counts={[{ emoji: "🔥", count: 12 }]}
      mine={[]}
    />
  );

  it("shows the new count at once and keeps it when the save works", async () => {
    toggleReaction.mockResolvedValue({ success: true, data: { active: true } });
    const user = userEvent.setup();
    renderWithIntl(bar());
    const fire = screen.getByRole("button", { name: "Fire, 12" });
    expect(fire.getAttribute("aria-pressed")).toBe("false");
    await user.click(fire);
    expect(
      screen
        .getByRole("button", { name: "Fire, 13" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(toggleReaction).toHaveBeenCalledWith({ placeId, emoji: "🔥" });
  });

  it("puts the old count back and says so when the save fails", async () => {
    toggleReaction.mockResolvedValue({ success: false, error: "no" });
    const user = userEvent.setup();
    renderWithIntl(bar());
    await user.click(screen.getByRole("button", { name: "Fire, 12" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(
        "Not saved. Try again.",
      ),
    );
    expect(
      screen
        .getByRole("button", { name: "Fire, 12" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });

  // The critique: a new place showed a wall of zeros; a count shows only once someone has used the reaction.
  it("shows no count on a reaction nobody has used until it is pressed", async () => {
    toggleReaction.mockResolvedValue({ success: true, data: { active: true } });
    const user = userEvent.setup();
    renderWithIntl(bar());
    expect(screen.getByRole("button", { name: "Fire, 12" }).textContent).toBe(
      "🔥12",
    );
    const meh = screen.getByRole("button", { name: "Meh, 0" });
    expect(meh.textContent).toBe("😐");
    await user.click(meh);
    expect(screen.getByRole("button", { name: "Meh, 1" }).textContent).toBe(
      "😐1",
    );
  });

  it("labels the buttons in Indonesian", () => {
    renderWithIntl(bar(), "id");
    expect(screen.getByRole("button", { name: "Mantap, 12" })).toBeTruthy();
  });
});

// The critique: the report form preselected "Closed for good", so a hurried Send filed a closure report.
describe("ReportButton", () => {
  it("sends nothing until a reason is chosen, then sends that reason", async () => {
    submitFlag.mockResolvedValue({ success: true, data: { hidden: false } });
    const user = userEvent.setup();
    renderWithIntl(
      <ReportButton
        target={{ targetType: "place", targetId: placeId }}
        label="Report this place"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Report this place" }));
    const reasons = screen.getAllByRole<HTMLInputElement>("radio");
    expect(reasons.filter((r) => r.checked)).toEqual([]);
    const send = screen.getByRole("button", { name: "Send report" });
    await user.click(send);
    expect(submitFlag).not.toHaveBeenCalled();

    await user.click(screen.getByRole("radio", { name: "Not cheap anymore" }));
    await user.click(send);
    expect(submitFlag).toHaveBeenCalledWith({
      targetType: "place",
      targetId: placeId,
      reason: "Not cheap anymore",
    });
  });
});

// The design critique: the tag editor's Done sat above the 25 toggles, out of reach once they scrolled past.
describe("TagSection", () => {
  it("puts Done after the last toggle, and Done closes the editor and returns to Add tag", async () => {
    toggleTag.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    renderWithIntl(
      <TagSection
        placeId={placeId}
        counts={[
          { tag: "cash_only", count: 3 },
          { tag: "takeaway", count: 1 },
        ]}
        mine={["cash_only"]}
        signedIn
      />,
    );
    await user.click(screen.getByRole("button", { name: "Add tag" }));
    const fastWifi = screen.getByRole("button", { name: "Fast Wi-Fi" });
    expect(document.activeElement).toBe(fastWifi);
    const slowService = screen.getByRole("button", { name: "Slow service" });
    const done = screen.getByRole("button", { name: "Done" });
    expect(
      slowService.compareDocumentPosition(done) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(done);
    expect(screen.queryByRole("button", { name: "Fast Wi-Fi" })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Add tag" }),
    );
  });
});
