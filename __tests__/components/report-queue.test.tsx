// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportQueue } from "@/components/admin/report-queue";
import type { ReportItem } from "@/lib/queries/admin";
import { renderWithIntl } from "./render";

const moderate = vi.fn();
vi.mock("@/lib/actions/admin", () => ({
  moderate: (input: unknown) => moderate(input),
}));

afterEach(() => {
  cleanup();
  moderate.mockReset();
});

const lastReport: ReportItem = {
  targetType: "place",
  targetId: "5eed0002-0000-4000-8000-000000000007",
  placeName: "Lapak Senja Gianyar",
  excerpt: "",
  placeId: "5eed0002-0000-4000-8000-000000000007",
  hidden: false,
  reports: [
    {
      reason: "Not cheap anymore",
      reporter: "komang_demo",
      createdAt: new Date("2026-12-21T02:10:00Z"),
    },
  ],
  latest: new Date("2026-12-21T02:10:00Z"),
};

// The admin's Undo after Remove: the queue empties once the server answers, and the toast with Undo must stay.
describe("ReportQueue", () => {
  it("keeps the Undo toast after removing the last report empties the queue", async () => {
    moderate.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    const view = renderWithIntl(<ReportQueue items={[lastReport]} />);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    // React drops a rerender that arrives while the click's async action is still pending, so wait for its toast first.
    expect(await screen.findByText("Removed.")).toBeTruthy();
    // The server action revalidates /admin, so the page sends the queue again without the handled report.
    view.rerender(<ReportQueue items={[]} />);

    expect(screen.getByText("No reports. All clear.")).toBeTruthy();
    expect(screen.getByText("Removed.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(moderate).toHaveBeenLastCalledWith({
      targetType: "place",
      targetId: lastReport.targetId,
      decision: "restore",
    });
  });

  // Story 17: a review is known by its place and its words; one posted without words still names its place.
  it("names the place of each reported review and quotes the review's text when it has any", () => {
    const review = {
      ...lastReport,
      targetType: "review" as const,
      placeName: "Warung Lawar Pak Ketut Sudi",
      placeId: "5eed0002-0000-4000-8000-000000000011",
    };
    renderWithIntl(
      <ReportQueue
        items={[
          {
            ...review,
            targetId: "5eed0003-0000-4000-8000-000000000001",
            excerpt: "Promo kupon, klik tautan di profil saya!",
          },
          { ...review, targetId: "5eed0003-0000-4000-8000-000000000002" },
        ]}
      />,
    );

    const links = screen.getAllByRole("link", {
      name: "Warung Lawar Pak Ketut Sudi",
    });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      `/en/places/${review.placeId}`,
      `/en/places/${review.placeId}`,
    ]);
    expect(
      screen.getByText("Promo kupon, klik tautan di profil saya!").tagName,
    ).toBe("Q");
  });

  // Story 7: the whole app follows the chosen language. Reports keep the reason's English words, and a note is the reporter's own.
  it("shows each report's reason in the admin's language, beside the reporter's own note", () => {
    renderWithIntl(
      <ReportQueue
        items={[
          {
            ...lastReport,
            reports: [
              {
                reason: "Not cheap anymore: Nasi campur sekarang 45rb.",
                reporter: "komang_demo",
                createdAt: new Date("2026-12-21T02:10:00Z"),
              },
              {
                reason: "Closed for good",
                reporter: "wayan_demo",
                createdAt: new Date("2026-12-21T02:12:00Z"),
              },
            ],
          },
        ]}
      />,
      "id",
    );

    expect(
      screen.getByText("Sudah tidak murah: Nasi campur sekarang 45rb."),
    ).toBeTruthy();
    expect(screen.getByText("Sudah tutup permanen")).toBeTruthy();
  });
});
