import { expect, type Page, test } from "@playwright/test";
import { buildSeed } from "../lib/db/seed";
import { actAs, asHuman, quietMap, seededPlace } from "./helpers";

// The run points the site at a stand-in for PostHog (e2e/posthog-stand-in.mjs), which records what the browser
// and the server send, so these tests prove the growth plan's events leave the site.
const STAND_IN = `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 3419) + 1}`;

interface Sent {
  event: string;
  distinct_id?: string;
  properties: Record<string, unknown>;
}

async function sent(page: Page): Promise<Sent[]> {
  const response = await page.request.get(`${STAND_IN}/__events`);
  return response.json();
}

/**
 * Waits for an event to arrive; PostHog batches what the browser sends, so it can take a few seconds. The stand-in is
 * shared with the review and submit tests running beside this one, so a test names the event it means with `mine`.
 */
async function eventNamed(
  page: Page,
  event: string,
  mine: (sent: Sent) => boolean = () => true,
): Promise<Sent> {
  const match = (e: Sent) => e.event === event && mine(e);
  await expect
    .poll(async () => (await sent(page)).some(match), { timeout: 15_000 })
    .toBe(true);
  const found = (await sent(page)).find(match);
  if (!found) throw new Error(`No ${event} event arrived`);
  return found;
}

test.skip(
  ({ isMobile }) => isMobile,
  "One run of the events is enough; the stand-in is shared.",
);
test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context, baseURL, request }) => {
  await quietMap(context, baseURL);
  await asHuman(context);
  await request.post(`${STAND_IN}/__reset`);
});

const place = seededPlace("Warung Nasi Sambal Kebun");

test("a place page opened from a shared link sends place_opened and a page view with the region, language and share tag", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    extraHTTPHeaders: {
      "x-vercel-ip-country": "ID",
      "x-vercel-ip-country-region": "BA",
    },
  });
  await quietMap(context, baseURL);
  await asHuman(context);
  const page = await context.newPage();
  // A direct visit: the page's own events fire before the layout starts PostHog, and must still arrive.
  await page.goto(`/en/places/${place.slug}?utm_source=share`);
  const opened = await eventNamed(page, "place_opened");
  expect(opened.properties).toMatchObject({
    place_id: place.id,
    area: "Canggu",
    from: "share",
    region: "bali",
    language: "en",
    $process_person_profile: false,
  });
  const view = await eventNamed(page, "$pageview");
  expect(view.properties).toMatchObject({ utm_source: "share" });
  await context.close();
});

test("Directions and Share send their events with the place and its area", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
  });
  await page.goto(`/en/places/${place.slug}`);
  const directions = page.getByRole("link", { name: "Directions" });
  // Leave the test's page where it is: the link opens Google Maps in a new tab.
  await directions.evaluate((a) =>
    a.addEventListener("click", (e) => e.preventDefault()),
  );
  await directions.click();
  expect(
    (await eventNamed(page, "directions_tapped")).properties,
  ).toMatchObject({ place_id: place.id, area: "Canggu" });
  await page.getByRole("button", { name: "Share" }).click();
  expect((await eventNamed(page, "share_tapped")).properties).toMatchObject({
    place_id: place.id,
    area: "Canggu",
    method: "copy",
  });
});

test("an area page and a price filter send area_page_viewed and filter_used", async ({
  page,
}) => {
  await page.goto("/id/areas/seminyak");
  expect((await eventNamed(page, "area_page_viewed")).properties).toMatchObject(
    { area: "Seminyak", language: "id" },
  );
  await page.goto("/en/map");
  await page.getByRole("button", { name: "<20K", exact: true }).first().click();
  expect((await eventNamed(page, "filter_used")).properties).toMatchObject({
    filter: "price",
  });
});

// In-app links do not update document.referrer, so the source has to come from the page the visitor just left.
test("a place opened from an area page's list counts once, as coming from the area page", async ({
  page,
}) => {
  await page.goto("/en/areas/seminyak");
  await page.getByRole("link", { name: /Food Court Pasar Petang/ }).click();
  await expect(page).toHaveURL(/\/places\/food-court-pasar-petang/);
  const opened = await eventNamed(
    page,
    "place_opened",
    (e) => e.properties.area === "Seminyak",
  );
  expect(opened.properties).toMatchObject({ from: "area_page" });
  expect(
    (await sent(page)).filter((e) => e.event === "place_opened"),
  ).toHaveLength(1);
});

test("saving a review sends review_added from the server for the place, never under the member's id", async ({
  page,
  context,
  baseURL,
}) => {
  const seed = buildSeed();
  const member = seed.users.find((u) => u.username === "putu_demo");
  const target = seed.places.findLast(
    (p) =>
      !seed.reviews.some((r) => r.placeId === p.id && r.userId === member?.id),
  );
  if (!member || !target)
    throw new Error("The seed needs a member and a place");
  await actAs(context, baseURL, member.username);
  await page.goto(`/en/places/${target.slug}`);
  await page.getByRole("button", { name: "Write a review" }).first().click();
  const form = page.locator("form").filter({
    has: page.getByRole("heading", { name: "Your review" }),
  });
  await form.getByRole("radio", { name: "4 stars" }).click();
  await form.getByRole("button", { name: "Post review" }).click();
  // The seed's reviews plus the one just posted; the text never depends on the date.
  const total = seed.reviews.filter((r) => r.placeId === target.id).length + 1;
  await expect(
    page.getByRole("region", { name: `Reviews ${total}` }),
  ).toContainText("@putu_demo");
  const added = await eventNamed(
    page,
    "review_added",
    (e) => e.properties.place_id === target.id,
  );
  // A new random id per event: PostHog cannot tie it to the member.
  expect(added.distinct_id).not.toBe(member.id);
  expect(added.properties).toMatchObject({ place_id: target.id });
});
