import { expect, type Locator, type Page, test } from "@playwright/test";
import { byProject, quietMap, seededPlace } from "./helpers";

// Returning visitors: the first-visit opening has its own test.
test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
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
  await page.goto("/map");
  const listed = Number(
    (await resultsHeading(page).innerText()).match(/^\d+/)?.[0],
  );
  expect(listed).toBeGreaterThan(0);
  expect(await placesOnMap(page)).toBe(listed);
});

test("a price chip filters the map and the list, and the address keeps the filter", async ({
  page,
}) => {
  await page.goto("/map");
  await chip(page, "<20K").click();
  await expect(page).toHaveURL("/en/map?price=lt20k");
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
  await page.goto("/map");
  await page.getByRole("button", { name: /^Filter/ }).click();
  const panel = page.getByRole("dialog", { name: "Filter" });
  await panel.getByRole("button", { name: "Street food" }).click();
  await panel.getByRole("button", { name: "Show 5 places" }).click();
  await expect(panel).toBeHidden();
  await chip(page, "100K+").click();

  await expect(page).toHaveURL("/en/map?price=gt100k&cat=street_food");
  await expect(page.getByText("No places match.")).toBeVisible();
  await page
    .getByRole("button", { name: "Remove filter: Street food" })
    .click();
  await expect(page).toHaveURL("/en/map?price=gt100k");
  await expect(resultsHeading(page, "2 places in view")).toBeVisible();
});

test("Clear all filters returns to the whole map", async ({ page }) => {
  await page.goto("/map");
  const everything = await resultsHeading(page).innerText();
  await page.goto("/map?price=gt100k&cat=street_food&min=4.5");
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page).toHaveURL("/en/map");
  await expect(resultsHeading(page, everything)).toBeVisible();
});

test("searching by dish finds places across Bali, and clearing the search restores the map", async ({
  page,
}, testInfo) => {
  await page.goto("/map");
  await page
    .getByRole("searchbox", { name: "Search places" })
    .fill("babi guling");
  await expect(page).toHaveURL("/en/map?q=babi+guling");
  // On phones the closed list's heading invites a tap that opens it.
  const found = "3 results for “babi guling”";
  await expect(
    resultsHeading(page, byProject(testInfo, found, `Show ${found}`)),
  ).toBeVisible();
  expect(await placesOnMap(page)).toBe(3);

  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL("/en/map");
  await expect(resultsHeading(page, /places in view$/)).toBeVisible();
});

test("a pin opens the place's preview, Back closes it, and View place opens its page", async ({
  page,
}) => {
  await page.goto("/map?q=babi+guling");
  const pin = placePin(page, "Warung Babi Guling Bli Gede");
  const preview = page.getByRole("article", {
    name: "Warung Babi Guling Bli Gede",
  });
  await pin.click();
  await expect(preview).toBeVisible();
  await expect(page).toHaveURL(/^[^#]*\?q=babi\+guling&place=[0-9a-f-]{36}$/);

  await page.goBack();
  await expect(preview).toBeHidden();
  await expect(page).toHaveURL("/en/map?q=babi+guling");

  await pin.click();
  await preview.getByRole("link", { name: "View place" }).click();
  await expect(page).toHaveURL(/\/places\/[a-z0-9-]+$/);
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
  await page.goto("/map?q=babi+guling");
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
  await page.goto("/map");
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
  await page.goto("/map");
  const opening = page.getByRole("region", {
    name: "Good food, warung prices.",
  });
  // The map mounts only once the page has hydrated, so the press after it is not lost.
  await expect(page.getByLabel("Map of places to eat in Bali")).toBeVisible();
  await opening.getByRole("button", { name: "Browse the map" }).click();
  await expect(opening).toBeHidden();

  await page.reload();
  await expect(resultsHeading(page)).toBeVisible();
  await expect(opening).toHaveCount(0);
});

// Design critique, Near me: the list reads nearest first and the map shows the visitor with the
// nearest places. The spot is in Canggu, about 650 m from Warung Nasi Sambal Kebun.
test("Near me lists the nearest places first", async ({
  page,
  context,
}, testInfo) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -8.6478, longitude: 115.1385 });
  await page.goto("/map");
  await page.getByRole("button", { name: "Show my location" }).click();
  await expect(
    page.getByText(
      byProject(testInfo, "Nearest first", "Sort: nearest first"),
      { exact: true },
    ),
  ).toBeVisible();

  await openList(page);
  const rows = page
    .getByRole("list", { name: /places in view$/ })
    .getByRole("button");
  await expect(rows.nth(0)).toHaveAccessibleName(/^Warung Nasi Sambal Kebun/);
  await expect(rows.nth(1)).toHaveAccessibleName(/^Kedai Kopi Sawah Pagi/);
  await expect(rows.nth(2)).toHaveAccessibleName(/^Bakso Gerobak Pak Darto/);
});

// Design critique, Near me: outside Bali the map stays on the island and says why.
test("Near me outside Bali says so and keeps every place on the map", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  // Central Jakarta.
  await context.setGeolocation({ latitude: -6.1754, longitude: 106.8272 });
  await page.goto("/map");
  await page.getByRole("button", { name: "Show my location" }).click();
  await expect(
    page.getByText("You're outside Bali, so the map shows all places."),
  ).toBeVisible();
  await expect(resultsHeading(page, "30 places in view")).toBeVisible();
  await expect(page.getByText(/nearest first$/i)).toHaveCount(0);
});

// Design critique, offline notice: when every tile fails, the map says it cannot load.
test("the map says it can't load when its tiles keep failing", async ({
  page,
}) => {
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.abort("internetdisconnected"),
  );
  await page.goto("/map");
  await expect(
    page.getByRole("status").filter({
      hasText: "The map can't load. Are you offline?",
    }),
  ).toBeVisible();
});

// Design critique, filters move the map: a filter fits the map to the places it keeps, as a
// search does. Searching for one Canggu warung and clearing the search leaves the map close in
// on Canggu, where neither 100K+ place is.
test("a filter moves the map to show every place it keeps", async ({
  page,
}) => {
  await page.goto("/map?q=bakso+gerobak");
  // The pin stands alone only once the map has loaded and closed in on the search.
  await expect(placePin(page, "Bakso Gerobak Pak Darto")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL("/en/map");
  await expect(resultsHeading(page, /^[0-9] places? in view$/)).toBeVisible();

  await chip(page, "100K+").click();
  await expect(page).toHaveURL("/en/map?price=gt100k");
  await expect(resultsHeading(page, "2 places in view")).toBeVisible();
});

// Design critique, typed search on phones: sending the search opens the list it found.
test("sending a search from the phone's keyboard opens its results", async ({
  page,
}, testInfo) => {
  test.skip(
    byProject(testInfo, true, false),
    "The list is always open on desktop.",
  );
  await page.goto("/map");
  const search = page.getByRole("searchbox", { name: "Search places" });
  await search.fill("babi guling");
  await search.press("Enter");
  await expect(
    page.getByRole("button", { name: "3 results for “babi guling”" }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(search).not.toBeFocused();
  // Once the map closes in on the results its pin matches this name too, so the row is read from the list.
  await expect(
    page
      .getByRole("list", { name: "3 results for “babi guling”" })
      .getByRole("button", { name: /^Warung Babi Guling Bli Gede/ }),
  ).toBeVisible();
});

// Design critique, empty search: one message, then cuisines to try instead.
test("a search that finds nothing offers cuisines to try instead", async ({
  page,
}) => {
  await page.goto("/map?q=pizza");
  await expect(page.getByText("No “pizza”")).toHaveCount(0);
  await page.getByRole("button", { name: "Balinese", exact: true }).click();
  await expect(page).toHaveURL("/en/map?cuisine=bali");
  await expect(
    page.getByRole("searchbox", { name: "Search places" }),
  ).toHaveValue("");
});

// Design critique, place page on a phone: prices first, reactions after the actions, and a link back to the map.
test("on a phone the place page leads with its prices and links back to the map", async ({
  page,
}, testInfo) => {
  test.skip(
    !testInfo.project.name.endsWith("phone"),
    "Desktops show the actions in a column beside the prices",
  );
  const place = seededPlace("Warung Nasi Sambal Kebun");
  await page.goto(`/places/${place.id}`);
  const top = async (locator: Locator) =>
    (await locator.boundingBox())?.y ?? Number.NaN;
  const prices = await top(
    page.getByRole("heading", { name: "What it costs" }),
  );
  const review = await top(page.getByRole("link", { name: "Write a review" }));
  const reactions = await top(page.getByRole("group", { name: "Reactions" }));
  expect(prices).toBeLessThan(review);
  expect(review).toBeLessThan(reactions);

  await page.getByRole("link", { name: "Map", exact: true }).click();
  await expect(page).toHaveURL(`/en/map?place=${place.id}`);
  await expect(page.getByRole("article", { name: place.name })).toBeVisible();
});

/** Opens the phone's results list; on desktop the list is always open. */
async function openList(page: Page) {
  const toggle = page.locator("#results-heading button");
  if (await toggle.isVisible()) {
    if ((await toggle.getAttribute("aria-expanded")) === "false")
      await toggle.click();
  }
}

/** Waits for the slides of the sheet holding `inside`, so where it rests can be measured. */
const settled = (inside: Locator) =>
  inside.evaluate((element) =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.effect instanceof KeyframeEffect &&
            animation.effect.target?.contains(element),
        )
        .map((animation) => animation.finished),
    ),
  );

/**
 * A finger on the screen at a point. A touch, unlike a mouse, stays with the element it
 * pressed when it moves off it, which is what lets a short grab bar drag a whole sheet.
 */
async function finger(page: Page, x: number, y: number) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", dy: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y: y + dy }],
    });
  await touch("touchStart", 0);
  let moved = 0;
  return {
    /** Slides by `by` pixels, down when positive, in small steps. */
    async slide(by: number) {
      for (let step = 1; step <= 8; step++)
        await touch("touchMove", moved + (by * step) / 8);
      moved += by;
    },
    lift: () => touch("touchEnd", moved),
  };
}

const offsetOf = (sheet: Locator) =>
  sheet.evaluate(
    (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42,
  );

// Design fixes round: the phone's sheets drag by their grab bars, and slide back into place when let go.
test("on a phone the results sheet follows a finger up to open and down to peek", async ({
  page,
}, testInfo) => {
  test.skip(
    byProject(testInfo, true, false),
    "The list is always open on desktop.",
  );
  await page.goto("/map");
  const toggle = page.locator("#results-heading button");
  const sheet = page.locator("section", { has: toggle });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await settled(toggle);
  const start = await toggle.boundingBox();
  if (!start) throw new Error("The results sheet has no header on screen");

  const up = await finger(page, start.x + 20, start.y + start.height / 2);
  await up.slide(-300);
  await up.lift();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect.poll(() => offsetOf(sheet)).toBe(0);

  await settled(toggle);
  const top = await toggle.boundingBox();
  if (!top) throw new Error("The open sheet has no header on screen");
  const down = await finger(page, top.x + 20, top.y + top.height / 2);
  await down.slide(120);
  expect(await offsetOf(sheet)).toBeCloseTo(120, 0);
  await down.slide(180);
  await down.lift();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => offsetOf(sheet)).toBe(0);
});

test("on a phone the results sheet follows a 200 px drag up from the peek one to one", async ({
  page,
}, testInfo) => {
  test.skip(
    byProject(testInfo, true, false),
    "The list is always open on desktop.",
  );
  await page.goto("/map");
  const toggle = page.locator("#results-heading button");
  const sheet = page.locator("section", { has: toggle });
  await settled(toggle);
  const start = await toggle.boundingBox();
  if (!start) throw new Error("The results sheet has no header on screen");
  const up = await finger(page, start.x + 20, start.y + start.height / 2);
  await up.slide(-200);
  expect(await offsetOf(sheet)).toBeCloseTo(-200, 0);
  await up.lift();
});

test("on a phone the open place's sheet closes when dragged down", async ({
  page,
}, testInfo) => {
  test.skip(
    byProject(testInfo, true, false),
    "Desktops show the place above the list, with no sheet to drag.",
  );
  const place = seededPlace("Warung Nasi Sambal Kebun");
  await page.goto(`/map?place=${place.id}`);
  const preview = page.getByRole("article", { name: place.name });
  await settled(preview);
  const box = await preview.boundingBox();
  if (!box) throw new Error("The place's sheet is not on screen");
  // The grab bar sits just above the place's details.
  const drag = await finger(page, box.x + box.width / 2, box.y - 10);
  await drag.slide(250);
  await drag.lift();
  await expect(preview).toHaveCount(0);
  await expect(page).toHaveURL("/en/map");
});
