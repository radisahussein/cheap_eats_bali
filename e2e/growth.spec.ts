import { expect, test } from "@playwright/test";
import { quietMap, seededPlace } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
});

const place = seededPlace("Warung Nasi Sambal Kebun");

// Growth plan: every page has its own /en and /id address, paired by hreflang.
test("a bare address follows the browser's language, and each page names its translation", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ locale: "id-ID", baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL("/id");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  const alternates = await page
    .locator('link[rel="alternate"][hreflang]')
    .evaluateAll((links) =>
      links.map((link) => [
        link.getAttribute("hreflang"),
        new URL(link.getAttribute("href") ?? "").pathname,
      ]),
    );
  expect(alternates).toEqual([
    ["en", "/en"],
    ["id", "/id"],
    ["x-default", "/id"],
  ]);
  await context.close();
});

test("an unknown address under a language is a 404, and a page's links keep the language", async ({
  page,
}) => {
  const missing = await page.goto("/id/no-such-page");
  expect(missing?.status()).toBe(404);
  await page.goto(`/id/places/${place.id}`);
  const area = page.getByRole("link", { name: place.area, exact: true });
  await expect(area.first()).toHaveAttribute("href", /^\/id\/areas\//);
});

// Growth plan: area pages for search, with structured data.
test("an area page lists its places and describes them as structured data", async ({
  page,
}) => {
  await page.goto("/en/areas/seminyak");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Cheap eats in Seminyak, Bali",
    }),
  ).toBeVisible();
  const links = page.getByRole("main").getByRole("link", { name: /^[A-Z]/ });
  expect(await links.count()).toBeGreaterThan(1);

  const json = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      "{}",
  );
  expect(json["@type"]).toBe("CollectionPage");
  const items = json.mainEntity.itemListElement;
  expect(items.length).toBeGreaterThan(1);
  expect(items[0].item["@type"]).toBe("Restaurant");
  expect(items[0].item.url).toContain("/en/places/");

  expect((await page.goto("/en/areas/atlantis"))?.status()).toBe(404);
});

// Growth plan: a Directions button and a share link per place.
test("a place page opens directions at its coordinates and shares through the share sheet icon", async ({
  page,
}) => {
  await page.goto(`/en/places/${place.id}`);
  const directions = page.getByRole("link", { name: "Directions" });
  await expect(directions).toHaveAttribute(
    "href",
    `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`,
  );
  await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Share on WhatsApp" }),
  ).toHaveCount(0);
});

test("the sitemap, robots file and privacy page answer", async ({
  request,
  page,
}) => {
  // The test build loads sample places, so it must tell search engines to stay away.
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Disallow: /");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);

  await page.goto("/id/privacy");
  await expect(
    page.getByRole("heading", { level: 1, name: "Privasi" }),
  ).toBeVisible();
  await expect(
    page.getByText("tanpa cookie, tanpa penyimpanan lokal"),
  ).toBeVisible();
});

test("without a PostHog key the site sets no cookies of its own and sends nothing to PostHog", async ({
  page,
  context,
}) => {
  const outside: string[] = [];
  page.on("request", (request) => {
    if (/posthog/.test(request.url())) outside.push(request.url());
  });
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  expect(outside).toEqual([]);
  // The first-visit opening is dismissed in this test, so its cookie is the only one that may exist.
  expect((await context.cookies()).map((cookie) => cookie.name)).toEqual([
    "ceb_intro",
  ]);
});
