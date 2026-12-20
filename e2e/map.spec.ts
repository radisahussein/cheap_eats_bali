import { expect, type Page, test } from "@playwright/test";
import { INTRO_COOKIE } from "../lib/constants";

// A transparent 1x1 PNG served for every tile, so no test depends on the tile server.
const BLANK_TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

test.beforeEach(async ({ context, baseURL }) => {
  await context.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ contentType: "image/png", body: BLANK_TILE }),
  );
  // Returning visitors: the first-visit opening has its own test.
  await context.addCookies([{ name: INTRO_COOKIE, value: "1", url: baseURL }]);
});

const map = (page: Page) =>
  page.getByRole("region", { name: "Map of places to eat in Bali" });
// The phone's heading also holds the desktop wording, hidden, so tests read its accessible name.
const resultsHeading = (page: Page, name?: string | RegExp) =>
  page.getByRole("heading", { level: 1, name, exact: true });
// List rows show the same price labels, so chips are matched by their exact name.
const chip = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const placePin = (page: Page, name: string) =>
  map(page).getByRole("button", { name: new RegExp(`^${name}, `) });

/** Every place the map shows: single pins plus the places inside each cluster. */
async function placesOnMap(page: Page) {
  const markers = map(page).getByRole("button");
  await expect(markers.first()).toBeVisible();
  let count = 0;
  for (const name of await markers.evaluateAll((all) =>
    all.map((marker) => marker.getAttribute("title") ?? ""),
  )) {
    const cluster = name.match(/^(\d+) places, zoom in to see them$/);
    count += cluster ? Number(cluster[1]) : 1;
  }
  return count;
}

// The goal: a full-screen map of the places, with filters and search kept in the URL.
test("the map shows every listed place, as a price pin or inside a cluster", async ({
  page,
}) => {
  await page.goto("/");
  const listed = Number(
    (await resultsHeading(page).innerText()).match(/^\d+/)?.[0],
  );
  expect(listed).toBeGreaterThan(0);
  expect(await placesOnMap(page)).toBe(listed);
});

test("a price chip filters the map and the list, and the address keeps the filter", async ({
  page,
}) => {
  await page.goto("/");
  await chip(page, "<20K").click();
  await expect(page).toHaveURL("/?price=lt20k");
  // 14 of the 30 sample places cost under Rp20K a person.
  await expect(resultsHeading(page, "14 places in view")).toBeVisible();
  expect(await placesOnMap(page)).toBe(14);

  await page.reload();
  await expect(chip(page, "<20K")).toHaveAttribute("aria-pressed", "true");
  await expect(resultsHeading(page, "14 places in view")).toBeVisible();
});

test("filters that match nothing say so, and removing one brings places back", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Filter/ }).click();
  const panel = page.getByRole("dialog", { name: "Filter" });
  await panel.getByRole("button", { name: "Street food" }).click();
  await panel.getByRole("button", { name: "Show 5 places" }).click();
  await expect(panel).toBeHidden();
  await chip(page, "100K+").click();

  await expect(page).toHaveURL("/?price=gt100k&cat=street_food");
  await expect(page.getByText("No places match.")).toBeVisible();
  await page
    .getByRole("button", { name: "Remove filter: Street food" })
    .click();
  await expect(page).toHaveURL("/?price=gt100k");
  await expect(resultsHeading(page, "2 places in view")).toBeVisible();
});

test("Clear all filters returns to the whole map", async ({ page }) => {
  await page.goto("/");
  const everything = await resultsHeading(page).innerText();
  await page.goto("/?price=gt100k&cat=street_food&min=4.5");
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page).toHaveURL("/");
  await expect(resultsHeading(page, everything)).toBeVisible();
});

test("searching by dish finds places across Bali, and clearing the search restores the map", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("searchbox", { name: "Search places" })
    .fill("babi guling");
  await expect(page).toHaveURL("/?q=babi+guling");
  await expect(
    resultsHeading(page, "3 results for “babi guling”"),
  ).toBeVisible();
  expect(await placesOnMap(page)).toBe(3);

  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL("/");
  await expect(resultsHeading(page, /places in view$/)).toBeVisible();
});

test("a pin opens the place's preview, Back closes it, and View place opens its page", async ({
  page,
}) => {
  await page.goto("/?q=babi+guling");
  const pin = placePin(page, "Warung Babi Guling Bli Gede");
  const preview = page.getByRole("article", {
    name: "Warung Babi Guling Bli Gede",
  });
  await pin.click();
  await expect(preview).toBeVisible();
  await expect(page).toHaveURL(/^[^#]*\?q=babi\+guling&place=[0-9a-f-]{36}$/);

  await page.goBack();
  await expect(preview).toBeHidden();
  await expect(page).toHaveURL("/?q=babi+guling");

  await pin.click();
  await preview.getByRole("link", { name: "View place" }).click();
  await expect(page).toHaveURL(/\/places\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Warung Babi Guling Bli Gede",
    }),
  ).toBeVisible();
});

test("keyboard users open a place from its pin, and Escape takes them back to it", async ({
  page,
}) => {
  await page.goto("/?q=babi+guling");
  const pin = placePin(page, "Warung Babi Guling Bli Gede");
  await pin.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Warung Babi Guling Bli Gede",
    }),
  ).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(pin).toBeFocused();
});

test("the skip link leads to the list, whose rows open the same places", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Skip to the list of places" }).focus();
  await page.keyboard.press("Enter");
  await expect(resultsHeading(page)).toBeFocused();

  const row = page
    .getByRole("list", { name: /places in view$/ })
    .getByRole("button", { name: /^Warung Babi Guling Bli Gede/ });
  await row.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Warung Babi Guling Bli Gede",
    }),
  ).toBeFocused();
});

test("first-time visitors see the opening once", async ({ page, context }) => {
  await context.clearCookies();
  await page.goto("/");
  const opening = page.getByRole("region", {
    name: "Good food, warung prices.",
  });
  await opening.getByRole("button", { name: "Browse the map" }).click();
  await expect(opening).toBeHidden();

  await page.reload();
  await expect(resultsHeading(page)).toBeVisible();
  await expect(opening).toHaveCount(0);
});
