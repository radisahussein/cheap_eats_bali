import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { parseEnv } from "../lib/env";
import { securityHeaders } from "../lib/security-headers";
import { actAs, pinByAddress, quietMap, seededPlace } from "./helpers";

// Security pass: pages carry a Content-Security-Policy and the other security headers, the policy blocks what it
// does not name and refuses framing, and the map, place page and add-a-place map still load everything they need.

/** Collects every policy violation the pages of a context report, as "directive blocked-address". */
async function recordViolations(context: BrowserContext) {
  await context.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { cspViolations: seen });
    document.addEventListener("securitypolicyviolation", (event) =>
      seen.push(`${event.effectiveDirective} ${event.blockedURI}`),
    );
  });
}

const violations = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { cspViolations: string[] }).cspViolations,
  );

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
  await recordViolations(context);
});

test("every page answers with the security headers and without naming its framework", async ({
  request,
}) => {
  // The test server runs a production build in demo mode with no service keys, and PostHog pointed at a stand-in (playwright.config.ts).
  const expected = securityHeaders(
    parseEnv({
      NODE_ENV: "production",
      DEMO_MODE: "true",
      NEXT_PUBLIC_POSTHOG_KEY: "phc_e2e_stand_in",
      NEXT_PUBLIC_POSTHOG_HOST: `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 3419) + 1}`,
    }),
  );
  for (const path of ["/", "/sign-in", "/places/not-a-place"]) {
    const response = await request.get(path);
    const headers = response.headers();
    for (const { key, value } of expected) {
      expect(headers[key.toLowerCase()], `${key} on ${path}`).toBe(value);
    }
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("the map, a place page and the add-a-place map load with nothing blocked", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/map");
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible();
  expect(await violations(page)).toEqual([]);

  await page.goto(`/places/${seededPlace("Warung Nasi Sambal Kebun").id}`);
  await page
    .getByRole("figure", { name: "Map showing where this place is" })
    .scrollIntoViewIfNeeded();
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible();
  expect(await violations(page)).toEqual([]);

  await actAs(context, baseURL, "ayu_demo");
  await page.goto("/submit");
  // The map mounts once the page has hydrated, so the search waits for it.
  await expect(
    page.getByRole("region", { name: "Map to choose the place's spot" }),
  ).toBeVisible();
  await pinByAddress(page, {
    fixture: "nominatim-pasar-badung.json",
    query: "Pasar Badung",
    pick: /^Pasar Badung/,
  });
  await expect(page.getByLabel(/Place name/)).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test("a script on the page cannot send data to a site the policy does not name", async ({
  page,
  context,
}) => {
  // The outside site answers, so only the policy can stop the request.
  await context.route("https://collector.example/**", (route) =>
    route.fulfill({
      body: "ok",
      headers: { "access-control-allow-origin": "*" },
    }),
  );
  await page.goto("/map");
  const sent = await page.evaluate(() =>
    fetch("https://collector.example/steal?c=1").then(
      () => true,
      () => false,
    ),
  );
  expect(sent).toBe(false);
  expect(await violations(page)).toContain(
    "connect-src https://collector.example/steal?c=1",
  );
});

test("no page, not even one on this site, can show the app inside a frame", async ({
  page,
  context,
}) => {
  // The framing page is served on the app's own address: Chrome refuses a frame of this local test server inside a
  // page from another host even with no policy at all, which would let the test pass without frame-ancestors.
  await context.route("**/framed", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<iframe src="/sign-in" title="app"></iframe>',
    }),
  );
  await page.goto("/framed");
  // Chrome shows its own error page in place of a page that refuses to be framed.
  await expect
    .poll(() =>
      page
        .frames()
        .find((f) => f !== page.mainFrame())
        ?.url(),
    )
    .toBe("chrome-error://chromewebdata/");
});

test("an admin link that repeats the place search opens the admin page", async ({
  page,
  context,
  baseURL,
}) => {
  // Zod reads every input: the address can carry q twice, which arrives as a list rather than one search.
  await actAs(context, baseURL, "admin_demo");
  const response = await page.goto("/admin?q=Warung&q=Babi");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Admin" }),
  ).toBeVisible();
});
