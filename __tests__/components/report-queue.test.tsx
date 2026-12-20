// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportQueue } from "@/components/admin/report-queue";
import en from "@/i18n/messages/en.json";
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
  label: "Lapak Senja Gianyar",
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
    // The server action revalidates /admin, so the page sends the queue again without the handled report.
    view.rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <ReportQueue items={[]} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText("No reports. All clear.")).toBeTruthy();
    expect(await screen.findByText("Removed.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(moderate).toHaveBeenLastCalledWith({
      targetType: "place",
      targetId: lastReport.targetId,
      decision: "restore",
    });
  });
});
