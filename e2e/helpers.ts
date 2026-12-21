import {
  type BrowserContext,
  expect,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { DEMO_USER_COOKIE, INTRO_COOKIE } from "../lib/constants";
import { buildSeed } from "../lib/db/seed";

// A transparent 1x1 PNG served for every tile, so no test depends on the tile server.
const BLANK_TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

/** PostHog drops events from browsers that announce automation; tests that read what it sends make this one look like a person's. */
export async function asHuman(context: BrowserContext) {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
    const agent = navigator.userAgent.replace("HeadlessChrome", "Chrome");
    Object.defineProperty(navigator, "userAgent", { get: () => agent });
  });
}

/** Blank map tiles and no first-visit opening. */
export async function quietMap(context: BrowserContext, baseURL?: string) {
  await context.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ contentType: "image/png", body: BLANK_TILE }),
  );
  await context.addCookies([{ name: INTRO_COOKIE, value: "1", url: baseURL }]);
}

const seed = buildSeed();

export function seededPlace(name: string) {
  const place = seed.places.find((p) => p.name === name);
  if (!place) throw new Error(`The seed has no place named ${name}`);
  return place;
}

/** The desktop and phone runs share one database, so each takes its own data. */
export const byProject = <T>(testInfo: TestInfo, desktop: T, phone: T) =>
  testInfo.project.name.endsWith("phone") ? phone : desktop;

/** Signs a browser context in as a demo member without the sign-in page; for tests about something else. */
export async function actAs(
  context: BrowserContext,
  baseURL: string | undefined,
  username: string,
) {
  const user = seed.users.find((u) => u.username === username);
  if (!user) throw new Error(`The seed has no @${username}`);
  await context.addCookies([
    { name: DEMO_USER_COOKIE, value: user.id, url: baseURL },
  ]);
}

/** Signs in through the demo sign-in page, as a person would. */
export async function signInAs(page: Page, username: string, role: string) {
  await page.goto("/sign-in");
  await page
    .getByRole("button", { name: `Sign in as @${username}, ${role}` })
    .click();
  await expect(page).toHaveURL("/en");
}

/** Chooses the spot on the pin step by an address search, then uses it. A real Nominatim answer saved in the fixtures answers the search, so no test calls OpenStreetMap. */
export async function pinByAddress(
  page: Page,
  { fixture, query, pick }: { fixture: string; query: string; pick: RegExp },
) {
  await page.route("https://nominatim.openstreetmap.org/**", (route) =>
    route.fulfill({
      path: `__tests__/fixtures/${fixture}`,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
    }),
  );
  await page
    .getByRole("searchbox", { name: "Search an address or place" })
    .fill(query);
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: pick }).click();
  await page.getByRole("button", { name: "Use this point" }).click();
}

/** Presses a control whose change shows at once and saves behind it, then waits for the save, so a reload sees it. */
export async function pressAndSave(page: Page, control: Locator) {
  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await control.click();
  await saved;
}

/** The place page's Directions link leads to the spot, within a few metres: the map's centre lands on whole pixels. */
export async function expectDirectionsTo(
  page: Page,
  spot: { lat: number; lng: number },
) {
  const href = await page
    .getByRole("link", { name: "Directions" })
    .getAttribute("href");
  const [lat, lng] = (new URL(href ?? "").searchParams.get("query") ?? "")
    .split(",")
    .map(Number);
  expect(lat).toBeCloseTo(spot.lat, 4);
  expect(lng).toBeCloseTo(spot.lng, 4);
}
