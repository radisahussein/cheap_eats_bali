import { expect, test } from "@playwright/test";
import { buildSeed } from "../lib/db/seed";
import { quietMap } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
});

const seed = buildSeed();
const places = seed.places;
const areas = new Set(places.map((place) => place.area));

// The root is a product home page; the map is one tap away at /map.
test("the home page shows the pitch, the live counts, the area chips and how the ranking works", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(
    page.getByRole("heading", { level: 1, name: "Good food, warung prices." }),
  ).toBeVisible();
  const counts = page.locator("dl").first();
  await expect(counts).toContainText(String(places.length));
  await expect(counts).toContainText(String(areas.size));
  await expect(
    page.getByRole("link", { name: "Seminyak", exact: true }),
  ).toHaveAttribute("href", "/en/areas/seminyak");
  await expect(
    page.getByRole("heading", { name: /Honest ranking/ }),
  ).toBeVisible();
  await page.getByRole("slider").fill("10");
  await expect(page.getByText("Warung Baru now ranks above")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Add a place" }).last(),
  ).toHaveAttribute("href", "/en/submit");
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page).toHaveTitle(
    "Cheap Eats Bali: cheap warungs and street food",
  );
});

test("the Indonesian home page is in Indonesian", async ({ page }) => {
  await page.goto("/id");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Makan enak, harga warung.",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Lihat peta" })).toHaveAttribute(
    "href",
    "/id/map",
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

test("the hero search opens the map with the words, and Browse the map opens it plain", async ({
  page,
}) => {
  await page.goto("/en");
  await page
    .getByRole("searchbox", { name: "Search places" })
    .first()
    .fill("babi guling");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/map?q=babi+guling");
  await expect(
    page.getByRole("searchbox", { name: "Search places" }),
  ).toHaveValue("babi guling");

  await page.goto("/en");
  await page.getByRole("link", { name: "Browse the map" }).click();
  await expect(page).toHaveURL("/en/map");
});

test("the header logo leads from the map back to the home page, and the home page shows every time", async ({
  page,
  isMobile,
}) => {
  await page.goto("/en/map");
  // On phones the search field replaces the wordmark on the map; the menu's Map row is covered elsewhere.
  test.skip(isMobile, "the wordmark is hidden on the phone's map");
  await page.getByRole("link", { name: "Cheap Eats Bali, home page" }).click();
  await expect(page).toHaveURL("/en");
  await page.goto("/en");
  await expect(page).toHaveURL("/en");
});

test("old map links with filters answer a permanent redirect to the same query under /map", async ({
  request,
}) => {
  const cases: [string, string][] = [
    ["/id?price=lt20k", "/id/map?price=lt20k"],
    ["/en?q=babi+guling&area=Ubud", "/en/map?q=babi+guling&area=Ubud"],
    ["/en?intro", "/en/map?intro="],
    [
      "/en?cat=street_food&utm_source=qr",
      "/en/map?cat=street_food&utm_source=qr",
    ],
  ];
  for (const [from, to] of cases) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(308);
    expect(response.headers().location, from).toContain(to);
  }
});

test("a link with only campaign parameters stays on the home page", async ({
  request,
}) => {
  const response = await request.get("/en?utm_source=qr", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
});

test("Find food near me opens the map and asks for the location once", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -8.65, longitude: 115.216 });
  await page.addInitScript(() => {
    const ask = navigator.geolocation.getCurrentPosition.bind(
      navigator.geolocation,
    );
    Object.assign(window, { asked: 0 });
    navigator.geolocation.getCurrentPosition = (...args) => {
      Object.assign(window, {
        asked: (window as never as { asked: number }).asked + 1,
      });
      return ask(...args);
    };
  });
  await page.goto("/en");
  await page.getByRole("link", { name: "Find food near me" }).click();
  await expect(page).toHaveURL(/\/en\/map\?near=1$/);
  await expect
    .poll(() =>
      page.evaluate(() => (window as never as { asked: number }).asked),
    )
    .toBe(1);
});

test("on a first visit, Find food near me closes the opening it would repeat", async ({
  page,
  context,
}) => {
  await context.clearCookies();
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -8.65, longitude: 115.216 });
  await page.goto("/en");
  await page.getByRole("link", { name: "Find food near me" }).click();
  await expect(page).toHaveURL(/\/en\/map\?near=1$/);
  await expect(page.getByLabel("Map of places to eat in Bali")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Good food, warung prices." }),
  ).toHaveCount(0);
});
