import { expect, test } from "@playwright/test";
import { quietMap } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
});

test("the About page shows how a new place ranks as reviews arrive", async ({
  page,
}) => {
  await page.goto("/about");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /added by the people who eat/i,
    }),
  ).toBeVisible();
  const slider = page.getByRole("slider");
  await expect(page.getByText("Warung Lama still ranks above")).toBeVisible();
  // Ten five-star reviews score 4.65, past Warung Lama's 4.35.
  await slider.fill("10");
  await expect(page.getByText("Warung Baru now ranks above")).toBeVisible();
  await slider.fill("1");
  await expect(page.getByText("Warung Lama still ranks above")).toBeVisible();
});

test("the About page links to sign up and the map, and the header leads to it", async ({
  page,
  isMobile,
}) => {
  // The phone has no header link; its menu row is covered by the nav-menu component test.
  test.skip(isMobile, "the header link is desktop-only");
  await page.goto("/about");
  await expect(
    page.getByRole("link", { name: "Sign up" }).first(),
  ).toHaveAttribute("href", "/en/sign-up");
  await page.goto("/");
  await page
    .locator("header")
    .getByRole("link", { name: "How it works" })
    .click();
  await expect(page).toHaveURL(/\/about$/);
});

test("the Indonesian About page is in Indonesian", async ({ page }) => {
  await page.goto("/id/about");
  await expect(
    page.getByRole("link", { name: "Daftar" }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Warung Lama masih berada di atas"),
  ).toBeVisible();
});
