import { expect, type Page, test } from "@playwright/test";
import { buildSeed } from "../lib/db/seed";
import {
  expectDirectionsTo,
  pinByAddress,
  quietMap,
  signInAs,
} from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
});

/** The pin step: Use this point waits for a close look, which the address search gives. */
async function pinAtPasarBadung(page: Page) {
  // The map mounts only once the page has hydrated, so a click after it is not lost.
  await expect(
    page.getByRole("region", { name: "Map to choose the place's spot" }),
  ).toBeVisible();
  // Design critique: at island zoom the pin could land kilometres away, so the point waits for a closer look.
  const usePoint = page.getByRole("button", { name: "Use this point" });
  await expect(usePoint).toBeDisabled();
  await expect(page.getByText("Zoom in to place the pin.")).toBeVisible();
  await pinByAddress(page, {
    fixture: "nominatim-pasar-badung.json",
    query: "Pasar Badung",
    pick: /^Pasar Badung/,
  });
}

/** The details step: submitting early lists what to fix, and each fix drops its message at once. */
async function fillInDetails(page: Page, name: string) {
  // Validation runs on submit and moves focus to the summary of what to fix.
  await page.getByRole("button", { name: "Add this place" }).click();
  const summary = page.getByRole("alert").filter({ hasText: "Check these" });
  await expect(summary).toBeFocused();
  await expect(
    summary.getByRole("link", { name: "Choose a type." }),
  ).toBeVisible();

  await page.getByLabel(/Place name/).fill(name);
  await page.getByRole("button", { name: "Warung", exact: true }).click();
  // A fixed answer drops its message at once, and the area starts as the one around the pin.
  await expect(
    summary.getByRole("link", { name: "Choose a type." }),
  ).toHaveCount(0);
  await expect(page.getByLabel(/Area/)).toHaveValue("Denpasar");
  await page.getByRole("button", { name: "Under Rp20K" }).click();
  await page.getByLabel("Price list").fill("Nasi campur ayam 15rb\nEs teh 4rb");
  await page.getByRole("button", { name: "Balinese" }).click();
  await page
    .getByLabel(/Description/)
    .fill("Nasi campur dengan sambal matah, ramai saat makan siang.");
}

// The goal: a signed-in person drops a pin, fills in the details and lands on the new place's page.
// The spec: the pin step can search an address instead of dragging the map there.
test("submitting a place: sign-in, address search, pin, details, then the new place page", async ({
  page,
}, testInfo) => {
  // Both projects add a place into the same database, so each needs its own name.
  const name = `Warung Test ${testInfo.project.name}`;
  await page.goto("/submit");
  await expect(page).toHaveURL(/\/sign-in\?redirect_url=%2Fen%2Fsubmit/);

  await signInAs(page, "komang_demo", "Member");
  await page.goto("/submit");
  await expect(
    page.getByRole("heading", { level: 1, name: "Add a place" }),
  ).toBeVisible();
  await pinAtPasarBadung(page);
  await fillInDetails(page, name);
  await expect(page.getByRole("group", { name: "Photos" })).toHaveCount(0);
  await page.getByRole("button", { name: "Add this place" }).click();

  await expect(page).toHaveURL(/\/places\/[0-9a-f-]{36}/);
  await expect(
    page.getByRole("heading", { level: 1, name: name }),
  ).toBeVisible();
  await expect(
    page.getByText("Place added. Thanks for sharing."),
  ).toBeVisible();
  await expect(page.getByText("added by @komang_demo")).toBeVisible();
  await expect(page.getByText("Nasi campur ayam")).toBeVisible();
  await expect(page.getByText("15rb")).toBeVisible();
  // It sits where the search found Pasar Badung.
  await expectDirectionsTo(page, { lat: -8.6565446, lng: 115.2124325 });
  // The one-time mark leaves the address so a reload or a shared link stays quiet.
  await expect(page).toHaveURL(/\/places\/[0-9a-f-]{36}$/);

  // It is live on the map too.
  await page.goto(`/?q=${encodeURIComponent(name)}`);
  await expect(
    page.getByRole("heading", { level: 1, name: /1 result/ }),
  ).toBeVisible();
});

test("a place that does not exist shows the not-found page", async ({
  page,
}) => {
  await page.goto("/places/00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("This place wasn't found.")).toBeVisible();
});

test("the place page shows the price board, tags by count and reviews", async ({
  page,
}) => {
  const kebun = buildSeed().places.find(
    (p) => p.name === "Warung Nasi Sambal Kebun",
  );
  await page.goto(`/places/${kebun?.id}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Warung Nasi Sambal Kebun" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Warung Nasi Sambal Kebun, Canggu");
  const price = page.getByRole("region", { name: "What it costs" });
  await expect(price.getByRole("listitem").first()).toContainText(
    "Nasi campur ayam15rb",
  );
  // Every reviewer used the first tag; the others one each.
  const tags = page.getByRole("region", { name: "Tags" });
  await expect(
    tags.getByRole("listitem").filter({ hasText: "Cash only" }),
  ).toContainText("3");
  // Groups follow the spec's order, so the vibe tags come first.
  await expect(tags.getByRole("heading", { level: 3 }).first()).toHaveText(
    "Vibe",
  );
  await expect(
    page.getByRole("region", { name: /^Reviews/ }).getByRole("listitem"),
  ).toHaveCount(3);
});
