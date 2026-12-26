import { expect, test } from "@playwright/test";
import { actAs } from "./helpers";

// The goal: /profile/me is yours and sends signed-out visitors to sign in; /profile/[username] is public.
test("signed-out visitors to my profile sign in and land back on it", async ({
  page,
}) => {
  await page.goto("/profile/me");
  await expect(page).toHaveURL("/en/sign-in?redirect_url=%2Fen%2Fprofile%2Fme");
  await page.getByRole("button", { name: /Sign in as @ayu_demo/ }).click();
  await expect(page).toHaveURL("/en/profile/me");
  await expect(
    page.getByRole("heading", { level: 1, name: "@ayu_demo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign out" }).first(),
  ).toBeVisible();
});

test("anyone can read a profile: stats, places and reviews tabs", async ({
  page,
}) => {
  await page.goto("/profile/komang_demo");
  await expect(
    page.getByRole("heading", { level: 1, name: "@komang_demo" }),
  ).toBeVisible();
  await expect(page.getByText(/gives \d\.\d on average/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);

  await page.getByRole("tab", { name: /^Reviews/ }).click();
  // Every review here is komang's, so each one is headed by the place it reviews, linking to it.
  const panel = page.getByRole("tabpanel", { name: /^Reviews/ });
  await expect(panel.getByRole("link", { name: /^@/ })).toHaveCount(0);
  await expect(
    panel.getByRole("listitem").first().getByRole("link").first(),
  ).toHaveAttribute("href", /^\/en\/places\//);
  await page.getByRole("tab", { name: /^Places/ }).click();
  await page
    .getByRole("tabpanel", { name: /^Places/ })
    .getByRole("link")
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/places\//);
  await expect(page.getByRole("link", { name: /^@/ }).first()).toBeVisible();
});

// The design critique: my empty Reviews tab was one line with no next step.
test("my profile with no reviews leads to the map to find a place to review", async ({
  page,
  context,
  baseURL,
}) => {
  await actAs(context, baseURL, "admin_demo");
  await page.goto("/profile/me");
  await page.getByRole("tab", { name: /^Reviews/ }).click();
  await page
    .getByRole("tabpanel", { name: /^Reviews/ })
    .getByRole("link", { name: "Find a place to review" })
    .click();
  await expect(page).toHaveURL("/en/map");
});

test("an unknown username shows the not-found page", async ({ page }) => {
  const response = await page.goto("/profile/nobody_here");
  expect(response?.status()).toBe(404);
});

// The design critique: an address cut off inside a character answered with a bare "Internal Server Error".
test("an address that does not decode shows the not-found page", async ({
  page,
}) => {
  const response = await page.goto("/profile/%E0%A4%A");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "This page wasn't found." }),
  ).toBeVisible();
});
