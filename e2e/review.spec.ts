import { expect, type Page, test } from "@playwright/test";
import { DEMO_USER_COOKIE, INTRO_COOKIE } from "../lib/constants";
import { buildSeed } from "../lib/db/seed";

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

const REVIEWERS = ["komang_demo", "wayan_demo"];

/** One of the last seeded places neither reviewer has reviewed. The desktop and phone runs take different ones, so one run's review never changes the other's counts, and the place page test of submit.spec.ts reads another place again. */
function placeFor(username: string) {
  const seed = buildSeed();
  const reviewerIds = seed.users
    .filter((u) => REVIEWERS.includes(u.username))
    .map((u) => u.id);
  const open = seed.places.filter(
    (place) =>
      !seed.reviews.some(
        (r) => r.placeId === place.id && reviewerIds.includes(r.userId),
      ),
  );
  const place = open.at(-(REVIEWERS.indexOf(username) + 1));
  if (!place) throw new Error("The seed needs places without their reviews");
  return place;
}

async function signInAs(page: Page, username: string) {
  await page.getByRole("button", { name: new RegExp(`@${username}`) }).click();
}

// The goal: reviews need sign-in, take 1 to 5 stars, up to 3 emoji tags and optional text; reactions and tags are instant.
test("reviewing a place: sign in, rate, post, then react and tag", async ({
  page,
}, testInfo) => {
  const username = testInfo.project.name.endsWith("phone")
    ? "wayan_demo"
    : "komang_demo";
  const place = placeFor(username);
  await page.goto(`/places/${place.id}`);

  // Signed out, the review button leads to sign-in and back.
  await page.getByRole("link", { name: "Write a review" }).first().click();
  await expect(page).toHaveURL(/\/sign-in\?redirect_url=%2Fplaces%2F/);
  await signInAs(page, username);
  await expect(page).toHaveURL(`/places/${place.id}`);

  const reviews = page.getByRole("region", { name: /^Reviews/ });
  const heading = reviews.getByRole("heading", { level: 2 });
  const before = Number((await heading.textContent())?.match(/\d+/)?.[0]);
  await page.getByRole("button", { name: "Write a review" }).first().click();
  const form = page
    .getByRole("form")
    .or(page.locator("form"))
    .filter({
      has: page.getByRole("heading", { name: "Your review" }),
    });
  await expect(
    page.getByRole("heading", { name: "Your review" }),
  ).toBeFocused();

  // A rating is required; the form says so and keeps the rest.
  await form.getByLabel("Your review (optional)").fill("Murah dan enak.");
  await form.getByRole("button", { name: "Post review" }).click();
  await expect(form.getByRole("alert")).toHaveText("Choose a rating.");

  await form.getByRole("radio", { name: "4 stars" }).click();
  await form.getByRole("button", { name: /Fire/ }).click();
  await form.getByRole("button", { name: /Worth it/ }).click();
  await form.getByRole("checkbox", { name: "Post without my name" }).check();
  await form.getByRole("button", { name: "Post review" }).click();

  // The count changes once the page has refreshed, and the confirmation must still be showing after that.
  await expect(heading).toContainText(String(before + 1));
  await expect(page.getByText("Review posted.")).toBeVisible();
  // Anonymous: the review shows "Anonymous", never the name, and its writer cannot mark it helpful.
  const mine = reviews
    .getByRole("listitem")
    .filter({ hasText: "Murah dan enak." });
  await expect(mine).toContainText("Anonymous");
  await expect(mine).not.toContainText(username);
  await expect(mine.getByRole("button", { name: /Helpful/ })).toHaveCount(0);
  // One review per person: the button to write another is gone.
  await expect(
    page.getByRole("button", { name: "Write a review" }),
  ).toHaveCount(0);

  // Reactions count at once and a second press takes it back.
  const fire = page.getByRole("button", { name: /^Fire, \d+$/ });
  const count = Number(
    (await fire.getAttribute("aria-label"))?.match(/\d+/)?.[0],
  );
  await fire.click();
  await expect(
    page.getByRole("button", { name: `Fire, ${count + 1}` }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: `Fire, ${count + 1}` }).click();
  await expect(
    page.getByRole("button", { name: `Fire, ${count}` }),
  ).toHaveAttribute("aria-pressed", "false");

  // Tags: add one from the panel and it shows in its group.
  await page.getByRole("button", { name: "Add tag" }).click();
  await page.getByRole("button", { name: "Open late", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: "Tags" })
      .getByRole("listitem")
      .filter({ hasText: "Open late" }),
  ).toBeVisible();

  // Anyone can report a review; the form closes with a confirmation.
  await reviews.getByRole("button", { name: "Report" }).first().click();
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(
    page.getByText("Report sent. An admin will check it."),
  ).toBeVisible();
});

// The design direction: a toast shows top-centre under the band on every screen, so one raised far down a long page is still in view.
test("a toast raised at the bottom of the place page shows in view", async ({
  page,
  context,
  baseURL,
}) => {
  const seed = buildSeed();
  const komang = seed.users.find((u) => u.username === "komang_demo");
  if (!komang) throw new Error("The seed needs komang_demo");
  await context.addCookies([
    { name: DEMO_USER_COOKIE, value: komang.id, url: baseURL },
  ]);
  // The vote never reaches the server, so the page raises its error toast.
  await page.route("**/places/**", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.goto(`/places/${seed.places[0].id}`);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page
    .getByRole("button", { name: /^Helpful/ })
    .last()
    .click();

  await expect(
    page.getByRole("alert").getByText("Not saved. Try again."),
  ).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});
