import { expect, type Page, test } from "@playwright/test";
import { buildSeed } from "../lib/db/seed";
import {
  actAs,
  byProject,
  pressAndSave,
  quietMap,
  seededPlace,
} from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await quietMap(context, baseURL);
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

/** Writes a review: a rating is required, then it posts without the name, and the count and the list take it at once. */
async function postAnonymousReview(page: Page, username: string) {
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
}

/** A reaction counts at once and a second press takes it back. */
async function reactAndTakeBack(page: Page) {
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
  await expect(page).toHaveURL(`/en/places/${place.slug}`);

  await postAnonymousReview(page, username);
  await reactAndTakeBack(page);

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
  const reviews = page.getByRole("region", { name: /^Reviews/ });
  await reviews.getByRole("button", { name: "Report" }).first().click();
  await page.getByRole("radio", { name: "Spam or offensive" }).check();
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(
    page.getByText("Report sent. An admin will check it."),
  ).toBeVisible();

  // The writer still finds the review on their own profile, marked Anonymous; their public profile leaves it out.
  await page.goto("/profile/me");
  await page.getByRole("tab", { name: /^Reviews/ }).click();
  await expect(
    page
      .getByRole("tabpanel", { name: /^Reviews/ })
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: place.name }) }),
  ).toContainText("Anonymous");
  await page.goto(`/profile/${username}`);
  await page.getByRole("tab", { name: /^Reviews/ }).click();
  await expect(
    page
      .getByRole("tabpanel", { name: /^Reviews/ })
      .getByRole("link", { name: place.name }),
  ).toHaveCount(0);
});

// A toast stays fixed on screen (top-centre under the band, or at the bottom of a phone), so one raised far down a long page is still in view.
test("a toast raised at the bottom of the place page shows in view", async ({
  page,
  context,
  baseURL,
}) => {
  await actAs(context, baseURL, "komang_demo");
  // The vote never reaches the server, so the page raises its error toast.
  await page.route("**/places/**", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.goto(`/places/${seededPlace("Warung Nasi Sambal Kebun").id}`);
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

const reviewsOn = (page: Page) =>
  page.getByRole("region", { name: /^Reviews/ });
const reviewBy = (page: Page, username: string) =>
  reviewsOn(page)
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: `@${username}` }) });
const countIn = async (text: Promise<string | null>) =>
  Number((await text)?.match(/\d+/)?.[0]);

// Story 15: a member manages their own history, which includes taking back a review.
test("a member deletes their own review, from the place page or their profile, and may review again", async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  const [onPage, onProfile] = byProject(
    testInfo,
    ["Lapak Senja Gianyar", "Warung Pepes Mbok Rai"],
    ["Warung Tipat Cantok Bu Komang", "Sate Lilit Pinggir Jalan"],
  );
  await actAs(context, baseURL, "ayu_demo");
  await page.goto(`/places/${seededPlace(onPage).id}`);
  const heading = reviewsOn(page).getByRole("heading", { level: 2 });
  const before = await countIn(heading.textContent());
  const mine = reviewBy(page, "ayu_demo");
  // Your own review offers Delete instead of Report.
  await expect(mine.getByRole("button", { name: "Report" })).toHaveCount(0);

  // Keep it closes the question and leaves the review.
  await mine.getByRole("button", { name: "Delete" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete your review?" });
  await dialog.getByRole("button", { name: "Keep it" }).click();
  await expect(dialog).toBeHidden();
  await expect(mine).toHaveCount(1);

  await mine.getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Delete review" }).click();
  await expect(page.getByText("Review deleted.")).toBeVisible();
  await expect(heading).toContainText(String(before - 1));
  await expect(mine).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Write a review" }).first(),
  ).toBeVisible();

  // On the profile the list refreshes in place; both runs delete Ayu's reviews, so the tab's count is not checked.
  await page.goto("/profile/me");
  const tab = page.getByRole("tab", { name: /^Reviews/ });
  await tab.click();
  const row = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: onProfile }) });
  await row.getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Delete review" }).click();
  await expect(page.getByText("Review deleted.")).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(tab).toHaveAttribute("aria-selected", "true");

  // A second deletion in a row shows its confirmation again, and the one-time mark leaves the address.
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByText("Review deleted.")).toBeHidden();
  await page
    .getByRole("listitem")
    .filter({
      has: page.getByRole("link", {
        name: byProject(
          testInfo,
          "Nasi Pedas Simpang Lima",
          "Warung Tebing Ayam Betutu",
        ),
      }),
    })
    .getByRole("button", { name: "Delete" })
    .click();
  await dialog.getByRole("button", { name: "Delete review" }).click();
  await expect(page.getByText("Review deleted.")).toBeVisible();
  await expect(page).not.toHaveURL(/deleted=/);
});

// The goal: signed-in members mark other members' reviews helpful; signed-out visitors are sent to sign in.
test("a member marks another member's review helpful, and it stays marked until they take it back", async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  const place = seededPlace(
    byProject(testInfo, "Kedai Mujair Danau", "Siobak Pojok Pelabuhan"),
  );
  await page.goto(`/places/${place.id}`);
  await expect(
    reviewBy(page, "komang_demo").getByRole("link", { name: /^Helpful/ }),
  ).toHaveAttribute("href", /^\/en\/sign-in\?redirect_url=/);

  await actAs(context, baseURL, "wayan_demo");
  await page.reload();
  const helpful = reviewBy(page, "komang_demo").getByRole("button", {
    name: /^Helpful/,
  });
  const count = await countIn(helpful.textContent());
  await pressAndSave(page, helpful);
  await expect(helpful).toHaveAttribute("aria-pressed", "true");
  await expect(helpful).toContainText(String(count + 1));
  await page.reload();
  await expect(helpful).toHaveAttribute("aria-pressed", "true");
  await expect(helpful).toContainText(String(count + 1));
  await helpful.click();
  await expect(helpful).toHaveAttribute("aria-pressed", "false");
  await expect(helpful).toContainText(String(count));
});

// The goal: anyone can react to a place with an emoji, no account needed, once per emoji.
test("a visitor without an account reacts with an emoji, and it is still theirs after a reload", async ({
  page,
}, testInfo) => {
  const place = seededPlace(
    byProject(testInfo, "Kafe Buku Pantai Utara", "Grill Lumba-Lumba"),
  );
  await page.goto(`/places/${place.id}`);
  const worth = page.getByRole("button", { name: /^Worth it, \d+$/ });
  const count = await countIn(worth.getAttribute("aria-label"));
  await pressAndSave(page, worth);
  const mine = page.getByRole("button", { name: `Worth it, ${count + 1}` });
  await expect(mine).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(mine).toHaveAttribute("aria-pressed", "true");
});
