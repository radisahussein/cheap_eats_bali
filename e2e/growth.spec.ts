import { expect, test } from "@playwright/test";
import { asHuman, quietMap, seededPlace } from "./helpers";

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

test("with PostHog running, the site sets no cookie of its own and stores nothing in the browser for it", async ({
  page,
  context,
}) => {
  await asHuman(context);
  await page.goto("/en");
  // PostHog is on in this run (it points at a stand-in), and has sent its page view before the storage is read.
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(
              `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 3419) + 1}/__events`,
            )
          ).json()
        ).length,
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);
  // The first-visit opening is dismissed in this test, so its cookie is the only one that may exist.
  expect((await context.cookies()).map((cookie) => cookie.name)).toEqual([
    "ceb_intro",
  ]);
  const stored = await page.evaluate(() =>
    [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(
      (key) => /posthog|^ph_/i.test(key),
    ),
  );
  expect(stored).toEqual([]);
});

// Growth plan: a place page has a readable address, and the old id address redirects to it.
test("a place opens at its readable address, and its id address redirects there with the query kept", async ({
  page,
  request,
}) => {
  expect(place.slug).toBe("warung-nasi-sambal-kebun-canggu");
  // The redirect itself, before any page script runs: the place page removes some queries (such as ?added) on load.
  const redirect = await request.get(
    `/en/places/${place.id}?utm_source=qr&utm_campaign=warung`,
    { maxRedirects: 0 },
  );
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe(
    `/en/places/${place.slug}?utm_source=qr&utm_campaign=warung`,
  );
  await page.goto(`/en/places/${place.id}`);
  await expect(page).toHaveURL(`/en/places/${place.slug}`);
  await expect(
    page.getByRole("heading", { level: 1, name: place.name }),
  ).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    new RegExp(`/en/places/${place.slug}$`),
  );
});

// Growth plan: the area page lists cheapest first, with price chips, a small map and a last-updated line.
test("an area page orders its places cheapest first, filters by price chip and shows its map and update date", async ({
  page,
}) => {
  await page.goto("/en/areas/seminyak");
  const names = page.getByRole("main").getByRole("list").getByRole("link");
  await expect(names).toHaveText([
    /Food Court Pasar Petang/,
    /Warung Babi Guling Bli Gede/,
    /Dapur Ikan Pantai Barat/,
  ]);
  await expect(page.getByText(/Prices last checked/)).toBeVisible();
  await expect(
    page.getByRole("figure", { name: "Map showing where these places are" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Under Rp 20k" }).click();
  await expect(page).toHaveURL(/\?price=lt20k$/);
  await expect(names).toHaveText([/Food Court Pasar Petang/]);

  const json = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      "{}",
  );
  expect(
    json.mainEntity.itemListElement[0].item.servesCuisine.length,
  ).toBeGreaterThan(0);
});

test("an area page with fewer than 3 places is noindex, and a sample-data copy keeps every area noindex", async ({
  page,
}) => {
  // This run loads the sample data, so the layout's own noindex covers Seminyak (3 places) as well. The case where a
  // 3-place area is indexable is proved in __tests__/integration/area-metadata.test.ts, where sample data is not the issue.
  for (const area of ["kuta", "seminyak"]) {
    await page.goto(`/en/areas/${area}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  }
});

// A price chip that keeps no place must show a line, not crash the page.
test("an area page price chip that matches no place says so instead of failing", async ({
  page,
}) => {
  await page.goto("/en/areas/kuta?price=20-50k");
  await expect(
    page.getByText("No places in this area match this price yet."),
  ).toBeVisible();
  await expect(page.getByRole("figure")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { level: 1, name: /Kuta/ }),
  ).toBeVisible();
});

// Growth plan: a link preview image per place and per area, also for a place with no photo.
test("place and area pages name a generated preview image that the site serves", async ({
  page,
  request,
}) => {
  for (const path of [`/en/places/${place.slug}`, "/en/areas/seminyak"]) {
    await page.goto(path);
    const image = page.locator('meta[property="og:image"]');
    await expect(image).toHaveCount(1);
    const src = new URL((await image.getAttribute("content")) ?? "").pathname;
    expect(src).toContain("opengraph-image");
    const response = await request.get(src);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
  // The place page keeps the site's own name and language in its preview.
  await page.goto(`/en/places/${place.slug}`);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    "content",
    "Cheap Eats Bali",
  );
});

// Growth plan: both share paths tag the link utm_source=share.
test("the share link carries the share tag", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    // No share sheet on desktop, so sharing copies the link.
    Object.defineProperty(navigator, "share", { value: undefined });
  });
  await page.goto(`/en/places/${place.slug}`);
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copied).pathname).toBe(`/en/places/${place.slug}`);
  expect(new URL(copied).searchParams.get("utm_source")).toBe("share");
});

// Signing in must return to the page asked for. Next keeps the answer to a prefetch of a signed-in-only
// page, and for a signed-out visitor that answer is a redirect to sign-in, reused after signing in.
for (const path of ["/en", "/id", "/en/areas/seminyak"]) {
  test(`${path} never prefetches the sign-in-only Add place page`, async ({
    page,
  }) => {
    const prefetched: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.searchParams.has("_rsc")) prefetched.push(url.pathname);
    });
    await page.goto(path);
    await expect
      .poll(() => prefetched.length, {
        message: "other links are prefetched, so the wait is meaningful",
        timeout: 20_000,
      })
      .toBeGreaterThan(0);
    expect(prefetched.filter((p) => p.endsWith("/submit"))).toEqual([]);
  });
}
