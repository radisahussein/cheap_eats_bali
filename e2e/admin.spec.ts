import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  actAs,
  byProject,
  expectDirectionsTo,
  pinByAddress,
  quietMap,
  seededPlace,
  signInAs,
} from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
});

// The goal: /admin is for admins only, who see reports, places and users there.
// Other tests report places and reviews at the same time, so the empty queue's wording is checked in __tests__/components/report-queue.test.tsx.
test("the admin page opens on reports, and a place search with no match says so", async ({
  page,
}) => {
  await signInAs(page, "admin_demo", "Admin");
  await page.goto("/admin");
  await expect(page.getByRole("tab", { name: /^Reports/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: /^Places/ }).click();
  await page
    .getByRole("searchbox", { name: "Search places by name" })
    .fill("zzz-none");
  await page.keyboard.press("Enter");
  await expect(page.getByText("No places match.")).toBeVisible();
});

// The goal: admins make members admins and back, and suspend and reinstate them; never themselves.
test("the admin makes a member an admin and back, suspends and reinstates them, and can undo a suspension", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  // Desktop and phone runs each use their own member, so neither run changes the other's.
  const member = testInfo.project.name.endsWith("phone")
    ? "putu_demo"
    : "rizky_demo";
  await signInAs(page, "admin_demo", "Admin");
  await page.goto("/admin");
  await page.getByRole("tab", { name: /^Users/ }).click();
  const own = page.getByRole("listitem").filter({ hasText: "@admin_demo" });
  await expect(own.getByRole("button")).toHaveCount(0);
  const choose = rowAction(page, `@${member}`);

  const other = await browser.newContext({ baseURL });
  const memberPage = await other.newPage();
  await signInAs(memberPage, member, "Member");

  await choose("Make admin");
  await expect(page.getByText(`@${member} is now an admin.`)).toBeVisible();
  expect((await memberPage.goto("/admin"))?.status()).toBe(200);

  await choose("Make member");
  await expect(
    page.getByText(`@${member} is no longer an admin.`),
  ).toBeVisible();
  expect((await memberPage.goto("/admin"))?.status()).toBe(403);

  await choose("Suspend");
  await expect(page.getByText(`@${member} is suspended.`)).toBeVisible();
  expect((await memberPage.goto("/submit"))?.status()).toBe(403);

  await choose("Reinstate");
  await expect(page.getByText(`@${member} is reinstated.`)).toBeVisible();
  expect((await memberPage.goto("/submit"))?.status()).toBe(200);

  // The design critique: Suspend took one press; it now sits in the row's menu and its toast offers Undo.
  await choose("Suspend");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText(`@${member} is reinstated.`)).toBeVisible();
  expect((await memberPage.goto("/submit"))?.status()).toBe(200);
  await other.close();
});

/** Presses one action in the menu of the admin row named `name`. */
const rowAction = (page: Page, name: string) => async (action: string) => {
  const row = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: `Actions for ${name}` }) });
  await row.getByRole("button", { name: `Actions for ${name}` }).click();
  await row.getByRole("button", { name: action, exact: true }).click();
};

/** A signed-in member's browser, apart from the test's own page. */
async function memberPage(
  browser: Browser,
  baseURL: string | undefined,
  username: string,
) {
  const context = await browser.newContext({ baseURL });
  await quietMap(context, baseURL);
  await actAs(context, baseURL, username);
  return context.newPage();
}

// The goal: three signed-in members' reports hide a place until an admin decides; Keep shows it again.
test("three members' reports hide a place until the admin keeps it", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  const place = seededPlace(
    byProject(
      testInfo,
      "Rumah Makan Minang Bundo Ani",
      "Restoran Taman Teratai",
    ),
  );
  const members = ["ayu_demo", "komang_demo", "wayan_demo"];
  for (const [i, member] of members.entries()) {
    const reporter = await memberPage(browser, baseURL, member);
    await reporter.goto(`/places/${place.id}`);
    await reporter.getByRole("button", { name: "Report this place" }).click();
    await reporter.getByRole("radio", { name: "Closed for good" }).check();
    await reporter.getByRole("button", { name: "Send report" }).click();
    // The last report hides the place, so its page turns into the notice in place of the confirmation.
    await expect(
      reporter.getByText(
        i < members.length - 1
          ? "Report sent. An admin will check it."
          : "An admin is checking reports about this place.",
      ),
    ).toBeVisible();
    await reporter.context().close();
  }
  await page.goto(`/places/${place.id}`);
  await expect(
    page.getByRole("heading", { name: "This place is being reviewed." }),
  ).toBeVisible();

  const admin = await memberPage(browser, baseURL, "admin_demo");
  await admin.goto("/admin");
  const item = admin
    .getByRole("listitem")
    .filter({ has: admin.getByRole("link", { name: place.name }) });
  await expect(item).toContainText("3 reports");
  await expect(item).toContainText("hidden automatically");
  await item.getByRole("button", { name: "Keep" }).click();
  await expect(admin.getByText("Kept. The reports are closed.")).toBeVisible();
  await expect(item).toHaveCount(0);

  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: place.name }),
  ).toBeVisible();
});

// The goal: the admin removes a reported review, with Undo for a mistake.
test("the admin removes a reported review, and Undo brings it back", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  const place = seededPlace(
    byProject(testInfo, "Warung Lawar Pak Ketut Sudi", "Kantin Sayur Hijau"),
  );
  const reporter = await memberPage(browser, baseURL, "ayu_demo");
  await reporter.goto(`/places/${place.id}`);
  const wayans = (on: Page) =>
    on
      .getByRole("listitem")
      .filter({ has: on.getByRole("link", { name: "@wayan_demo" }) });
  await wayans(reporter).getByRole("button", { name: "Report" }).click();
  await reporter.getByRole("radio", { name: "Spam or offensive" }).check();
  await reporter.getByRole("button", { name: "Send report" }).click();
  await expect(
    reporter.getByText("Report sent. An admin will check it."),
  ).toBeVisible();
  await reporter.context().close();

  await signInAs(page, "admin_demo", "Admin");
  await page.goto("/admin");
  // A reported review is known by the place it is on.
  const item = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: place.name }) });
  await expect(item).toContainText("Review");
  await expect(item).toContainText("Spam or offensive");
  await item.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Removed.")).toBeVisible();

  const visitor = await browser.newPage({ baseURL });
  await visitor.goto(`/places/${place.id}`);
  await expect(wayans(visitor)).toHaveCount(0);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Restored.")).toBeVisible();
  await visitor.reload();
  await expect(wayans(visitor)).toHaveCount(1);
  await visitor.close();
});

/** Finds the place in the Places tab and opens its edit page from the row's menu. */
async function openEditPage(page: Page, placeName: string) {
  await page.goto("/admin");
  await page.getByRole("tab", { name: /^Places/ }).click();
  await page
    .getByRole("searchbox", { name: "Search places by name" })
    .fill(placeName);
  await page.keyboard.press("Enter");
  // The search loads a new page; the same row's menu on the page before it would close as it goes.
  await expect(page).toHaveURL(/[?&]q=/);
  await page.getByRole("button", { name: `Actions for ${placeName}` }).click();
  await page.getByRole("link", { name: `Edit ${placeName}` }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Edit place" }),
  ).toBeVisible();
  // Leaflet draws the small map only once the page has hydrated, so presses after it are not lost.
  await expect(
    page
      .getByRole("figure", { name: "Map showing where this place is" })
      .getByRole("link", { name: "Leaflet" }),
  ).toBeVisible();
}

// The spec: admins edit any place's details and spot, and remove or restore places.
test("the admin edits a place's details and spot, then removes and restores it", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  const place = seededPlace(
    byProject(testInfo, "Kafe Surfer Hemat", "Pusat Jajanan Lapangan Renon"),
  );
  const renamed = `${place.name} Baru`;
  await signInAs(page, "admin_demo", "Admin");
  await openEditPage(page, place.name);
  await expect(page.getByLabel(/Place name/)).toHaveValue(place.name);
  await page.getByLabel(/Place name/).fill(renamed);
  await page.getByLabel(/Area/).selectOption("Ubud");
  await page.getByRole("button", { name: "Change point" }).click();
  await pinByAddress(page, {
    fixture: "nominatim-jalan-raya-ubud.json",
    query: "Jalan Raya Ubud",
    pick: /Penestanan/,
  });
  await expect(page.getByLabel(/Place name/)).toHaveValue(renamed);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();

  const visitor = await browser.newPage({ baseURL });
  await visitor.goto(`/places/${place.id}`);
  await expect(
    visitor.getByRole("heading", { level: 1, name: renamed }),
  ).toBeVisible();
  // Penestanan's point in the saved Nominatim answer.
  await expectDirectionsTo(visitor, { lat: -8.5046941, lng: 115.2539781 });

  const choose = rowAction(page, renamed);
  await choose("Remove");
  await expect(page.getByText("Removed.")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText("This place wasn't found.")).toBeVisible();
  await choose("Restore");
  await expect(page.getByText("Restored.")).toBeVisible();
  await visitor.reload();
  await expect(
    visitor.getByRole("heading", { level: 1, name: renamed }),
  ).toBeVisible();
  await visitor.close();
});
