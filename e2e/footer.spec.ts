import { expect, test } from "@playwright/test";

// Captain's ask: a copyright label with the owner's name and contact info in a footer on every page.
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
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    await page.screenshot({
      path: `${process.env.FOOTER_SHOTS ?? "test-results"}/footer${path.replace(/\//g, "-")}-${test.info().project.name}.png`,
    });
  });
}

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
