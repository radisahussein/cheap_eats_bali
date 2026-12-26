import { expect, test } from "@playwright/test";
import { quietMap, signInAs } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
});

for (const path of ["/", "/privacy", "/sign-in"]) {
  test(`${path} ends with the copyright line and the owner's contact links`, async ({
    page,
  }) => {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("© 2026 Radisa Rachmadi");
    await expect(
      footer.getByRole("link", { name: "radisahrachmadi@gmail.com" }),
    ).toHaveAttribute("href", "mailto:radisahrachmadi@gmail.com");
    await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/radisahussein",
    );
    await expect(
      footer.getByRole("link", { name: "LinkedIn" }),
    ).toHaveAttribute("href", "https://www.linkedin.com/in/radisarachmadi");
  });
}

// The map and the pin step fill the screen, so the footer must show without any scrolling.
test("the map's footer is on screen without scrolling", async ({ page }) => {
  await page.goto("/map");
  await expect(page.getByRole("contentinfo")).toBeInViewport({ ratio: 1 });
});

test("the Add place page keeps the footer on screen at the pin step", async ({
  page,
}) => {
  await signInAs(page, "komang_demo", "Member");
  await page.goto("/submit");
  await expect(
    page.getByRole("region", { name: "Map to choose the place's spot" }),
  ).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeInViewport({ ratio: 1 });
});

test("on a short page the footer sits at the bottom of the screen", async ({
  page,
}) => {
  await page.goto("/no-such-page");
  const box = await page.getByRole("contentinfo").boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(height);
});

test("the Indonesian page has the Indonesian footer and its own Privasi page", async ({
  page,
}) => {
  await page.goto("/id");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText(
    "© 2026 Radisa Rachmadi. Hak cipta dilindungi.",
  );
  await footer.getByRole("link", { name: "Privasi" }).click();
  await expect(page).toHaveURL(/\/id\/privacy$/);
});
