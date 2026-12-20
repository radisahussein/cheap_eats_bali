import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { actAs, geocoderAnswers, quietMap, seededPlace } from "./helpers";

// The goal: every screen works on a phone, with a keyboard and with a screen reader. axe checks the
// part a machine can judge against WCAG 2.2 A and AA: names, roles, labels, contrast and landmarks.
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

type Screen = {
  name: string;
  path: string;
  /** A demo member to sign in as. */
  as?: string;
  firstVisit?: boolean;
  open?: (page: Page) => Promise<void>;
};

// ayu, komang and wayan reviewed this place, so putu sees the review form.
const place = seededPlace("Warung Nasi Sambal Kebun");

const openDialog = (name: string) => async (page: Page) => {
  await page.getByRole("button", { name }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
};
const openTab = (name: RegExp) => async (page: Page) => {
  await page.getByRole("tab", { name }).click();
  await expect(page.getByRole("tab", { name })).toHaveAttribute(
    "aria-selected",
    "true",
  );
};

const SCREENS: Screen[] = [
  { name: "the opening on a first visit", path: "/", firstVisit: true },
  { name: "the map", path: "/" },
  { name: "the map's filter panel", path: "/", open: openDialog("Filter") },
  {
    name: "a place preview on the map",
    path: `/?place=${place.id}`,
    open: (page) =>
      expect(page.getByRole("article", { name: place.name })).toBeVisible(),
  },
  { name: "a place page", path: `/places/${place.id}` },
  {
    name: "the review form",
    path: `/places/${place.id}`,
    as: "putu_demo",
    open: async (page) => {
      await page
        .getByRole("button", { name: "Write a review" })
        .first()
        .click();
      await expect(
        page.getByRole("heading", { name: "Your review" }),
      ).toBeVisible();
    },
  },
  {
    name: "the report dialog",
    path: `/places/${place.id}`,
    open: openDialog("Report this place"),
  },
  { name: "the sign-in page", path: "/sign-in" },
  { name: "the pin step of adding a place", path: "/submit", as: "putu_demo" },
  {
    name: "the details step of adding a place",
    path: "/submit",
    as: "putu_demo",
    open: async (page) => {
      // Use this point waits for a close look at the map, which a found address gives.
      await geocoderAnswers(page, "nominatim-pasar-badung.json");
      await page
        .getByRole("searchbox", { name: "Search an address or place" })
        .fill("Pasar Badung");
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: /^Pasar Badung/ }).click();
      await page.getByRole("button", { name: "Use this point" }).click();
      await expect(page.getByLabel("Name")).toBeVisible();
    },
  },
  { name: "a member's profile", path: "/profile/ayu_demo" },
  { name: "my profile", path: "/profile/me", as: "ayu_demo" },
  { name: "the admin reports", path: "/admin", as: "admin_demo" },
  {
    name: "the admin places",
    path: "/admin",
    as: "admin_demo",
    open: openTab(/^Places/),
  },
  {
    name: "the admin users",
    path: "/admin",
    as: "admin_demo",
    open: openTab(/^Users/),
  },
  {
    name: "the admin's place editor",
    path: `/admin/places/${place.id}`,
    as: "admin_demo",
  },
  { name: "the forbidden page", path: "/admin", as: "putu_demo" },
  { name: "the not-found page", path: "/no-such-page" },
];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });
    for (const screen of SCREENS) {
      test(`${screen.name} passes the accessibility checks and fits the screen`, async ({
        page,
        context,
        baseURL,
      }) => {
        await quietMap(context, baseURL);
        if (screen.firstVisit) await context.clearCookies();
        if (screen.as) await actAs(context, baseURL, screen.as);
        await page.goto(screen.path, { waitUntil: "networkidle" });
        await screen.open?.(page);

        const { violations } = await new AxeBuilder({ page })
          .withTags(WCAG)
          .analyze();
        expect(
          violations.map(
            (v) =>
              `${v.id}: ${v.help} at ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
          ),
        ).toEqual([]);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
      });
    }
  });
}
