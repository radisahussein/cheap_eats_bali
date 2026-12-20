import { expect, type Page, test } from "@playwright/test";

async function signInAs(page: Page, username: string, role: string) {
  await page.goto("/sign-in");
  await page
    .getByRole("button", { name: `Sign in as @${username}, ${role}` })
    .click();
  await expect(page).toHaveURL("/");
}

// The goal: /admin is for admins only; the admin can see reports, places and users, and suspend or reinstate a member.
test("the admin page lists the three tabs, and an empty report queue says so", async ({
  page,
}) => {
  await signInAs(page, "admin_demo", "Admin");
  await page.goto("/admin");
  await expect(page.getByRole("tab", { name: /^Reports/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByText("No reports. All clear.")).toBeVisible();
  await page.getByRole("tab", { name: /^Places/ }).click();
  await page
    .getByRole("searchbox", { name: "Search places by name" })
    .fill("zzz-none");
  await page.keyboard.press("Enter");
  await expect(page.getByText("No places match.")).toBeVisible();
});

test("a suspended member is turned away from account pages until reinstated", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  // Desktop and phone runs each use their own member, so neither run changes the other's.
  const member = testInfo.project.name.endsWith("phone")
    ? "putu_demo"
    : "rizky_demo";
  await signInAs(page, "admin_demo", "Admin");
  await page.goto("/admin");
  await page.getByRole("tab", { name: /^Users/ }).click();
  const row = page.getByRole("listitem").filter({ hasText: `@${member}` });

  await row.getByRole("button", { name: "Suspend" }).click();
  await expect(page.getByText(`@${member} is suspended.`)).toBeVisible();

  const other = await browser.newContext({ baseURL });
  const memberPage = await other.newPage();
  await signInAs(memberPage, member, "Member");
  expect((await memberPage.goto("/submit"))?.status()).toBe(403);

  await row.getByRole("button", { name: "Reinstate" }).click();
  await expect(page.getByText(`@${member} is reinstated.`)).toBeVisible();
  expect((await memberPage.goto("/submit"))?.status()).toBe(200);
  await other.close();
});
