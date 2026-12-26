import { expect, type Page, test } from "@playwright/test";

/** Signs in through the demo account picker, the way a visitor would. */
async function signInAs(page: Page, username: string, role: string) {
  await page.goto("/sign-in");
  await page
    .getByRole("button", { name: `Sign in as @${username}, ${role}` })
    .click();
  await expect(page).toHaveURL("/en");
}

async function openMenu(page: Page, name: string) {
  const button = page.getByRole("button", { name });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  return page.getByRole("navigation", { name: "Menu" });
}

test("the map shows the layout shell, the place count and the sample-data notice", async ({
  page,
  isMobile,
}) => {
  await page.goto("/map");
  await expect(
    page.getByRole("heading", { level: 1, name: "30 places in view" }),
  ).toBeVisible();
  await expect(
    page.getByText("These are sample places for the demo."),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: isMobile ? "Add" : "Add a place" }),
  ).toBeVisible();
  await expect(page).toHaveTitle(
    "Cheap Eats Bali: cheap warungs and street food",
  );
});

test("the language switch opens the same page at its /id address, which survives a reload", async ({
  page,
  isMobile,
}) => {
  await page.goto("/map");
  const scope = isMobile
    ? await openMenu(page, "Menu")
    : page.locator("header");
  await scope.getByRole("link", { name: "Bahasa Indonesia" }).click();
  await expect(page).toHaveURL("/id/map");

  const heading = page.getByRole("heading", {
    level: 1,
    name: "30 tempat di area ini",
  });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

test("signed-out visitors to the admin page sign in and land back on it", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page).toHaveURL("/en/sign-in?redirect_url=%2Fen%2Fadmin");

  await page
    .getByRole("button", { name: "Sign in as @admin_demo, Admin" })
    .click();
  await expect(page).toHaveURL("/en/admin");
  await expect(
    page.getByRole("heading", { level: 1, name: "Admin" }),
  ).toBeVisible();
  await expect(
    page.getByText("30 places · 87 reviews · 6 users · 0 open reports"),
  ).toBeVisible();
});

test("a member who opens the admin page is told it is for admins only", async ({
  page,
}) => {
  await signInAs(page, "komang_demo", "Member");
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(403);
  await expect(
    page.getByRole("heading", { name: "This page is for admins only." }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Back to the map", exact: true })
    .click();
  await expect(page).toHaveURL("/en/map");
});

test("the menu lists Admin for admins, and signing out returns to signed-out state", async ({
  page,
}) => {
  await signInAs(page, "admin_demo", "Admin");
  const menu = await openMenu(page, "Menu for @admin_demo");
  await expect(menu.getByRole("link", { name: "Admin" })).toBeVisible();

  await menu.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("button", { name: "Menu for @admin_demo" }),
  ).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("Escape closes the menu and puts focus back on its button", async ({
  page,
}) => {
  await signInAs(page, "ayu_demo", "Member");
  const button = page.getByRole("button", { name: "Menu for @ayu_demo" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Map", exact: true }),
  ).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
  await expect(
    page.getByRole("link", { name: "Map", exact: true }),
  ).toBeHidden();
});

test("an unknown address shows the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "This page wasn't found." }),
  ).toBeVisible();
});
