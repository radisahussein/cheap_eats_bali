import { expect, type Page, test } from "@playwright/test";
import { INTRO_COOKIE } from "../lib/constants";
import { buildSeed } from "../lib/db/seed";

// A transparent 1x1 PNG served for every tile, so no test depends on the tile server.
const BLANK_TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

test.beforeEach(async ({ context, baseURL }) => {
  await context.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ contentType: "image/png", body: BLANK_TILE }),
  );
  await context.addCookies([{ name: INTRO_COOKIE, value: "1", url: baseURL }]);
});

async function signInAs(page: Page, username: string, role: string) {
  await page.goto("/sign-in");
  await page
    .getByRole("button", { name: `Sign in as @${username}, ${role}` })
    .click();
  await expect(page).toHaveURL("/");
}

// The goal: a signed-in person drops a pin, fills in the details and lands on the new place's page.
test("submitting a place: sign-in, pin, details, then the new place page", async ({
  page,
}, testInfo) => {
  // Both projects add a place into the same database, so each needs its own name.
  const name = `Warung Test ${testInfo.project.name}`;
  await page.goto("/submit");
  await expect(page).toHaveURL(/\/sign-in\?redirect_url=%2Fsubmit/);

  await signInAs(page, "komang_demo", "Member");
  await page.goto("/submit");
  await expect(
    page.getByRole("heading", { level: 1, name: "Add a place" }),
  ).toBeVisible();
  // The map mounts only once the page has hydrated, so a click after it is not lost.
  await expect(
    page.getByRole("region", { name: "Map to choose the place's spot" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Use this point" }).click();

  // Validation runs on submit and moves focus to the summary of what to fix.
  await page.getByRole("button", { name: "Add this place" }).click();
  const summary = page.getByRole("alert").filter({ hasText: "Check these" });
  await expect(summary).toBeFocused();
  await expect(
    summary.getByRole("link", { name: "Choose a type." }),
  ).toBeVisible();

  await page.getByLabel(/Place name/).fill(name);
  await page.getByRole("button", { name: "Warung", exact: true }).click();
  await page.getByLabel(/Area/).selectOption("Canggu");
  await page.getByRole("button", { name: "Under Rp20K" }).click();
  await page.getByLabel("Price list").fill("Nasi campur ayam 15rb\nEs teh 4rb");
  await page.getByRole("button", { name: "Balinese" }).click();
  await page
    .getByLabel(/Description/)
    .fill("Nasi campur dengan sambal matah, ramai saat makan siang.");
  await expect(
    page.getByText("Photo upload isn't set up on this copy."),
  ).toBeVisible();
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
