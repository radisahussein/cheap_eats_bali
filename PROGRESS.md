# Cheap Eats Bali — Progress

## Phase 1: Project Foundation ✅ COMPLETE

**Branch:** `phase/1-foundation`
**Date:** 2026-06-07

### What was done

| Task | Status | Commit |
|------|--------|--------|
| 1. Scaffold Next.js 16 + Bun | ✅ | `6324bf3` |
| 2. Database Schema (Drizzle + Neon) | ✅ | `3ff9183` |
| 3. Middleware (Arcjet + Clerk) | ✅ | `07f1e79` |
| 4. Clerk Webhook + User Sync | ✅ | `b10f1c4` |
| 5. i18n Setup (EN + ID) | ✅ | `4f3a951` |
| 6. Zod Validation Schemas | ✅ | `5f3d95b` |
| 7. Ranking Logic (TDD) | ✅ | `48b27d7` |

### What was verified

- `bun run type-check` → PASS
- `bun run lint` → PASS
- `bun run test` → 8 tests passing (5 ranking + 3 validations)
- Database migration applied to Neon — all 8 tables + 7 enums live
- Git branches: `main` → `stage` → `phase/1-foundation`

### Key decisions / notes

- Biome v2.4.16 installed (plan specified v1.9.4 schema — adapted to v2, all functionality equivalent)
- next-intl v4 API used (`requestLocale` pattern, not v3's `locale` parameter)
- Clerk custom JWT types declared in `types/clerk.d.ts` for `sessionClaims.metadata.role`
- `CLERK_WEBHOOK_SECRET` left empty — requires Clerk dashboard setup after deploy
- `.claude/` and `.superpowers/` excluded from git via `.gitignore`
- Husky pre-commit hook exports `$HOME/.bun/bin` to PATH (bun not in git hook PATH by default)

---

## Foundation polish ✅ COMPLETE

**Date:** 2026-12-20

### What was done

- Audit must-fixes: the build no longer needs `DATABASE_URL`; webhook foreign keys set null or cascade, the Clerk webhook upserts on `user.created` and `user.updated` and uses Clerk's `verifyWebhook` (svix removed); one review and one report per user and place; rating 1–5 check; `score` column dropped; Bayesian ranking (m = 3.5, C = 3) with reactions out of the rank; admin comes from `users.role` only; language from the saved cookie, then the browser.
- Zero-config mode: without `DATABASE_URL`, `lib/db` runs PGlite in memory with the real migrations and a fixed seed of 30 fictional places, 87 reviews, reactions, tags and 6 demo users (one admin). `bun run db:seed` seeds a real database.
- Auth: `lib/auth.ts` (`getCurrentUser`, `requireUser`, `requireAdmin`) uses Clerk when its keys are set, otherwise a cookie demo sign-in that production builds allow only with `DEMO_MODE=true`. `middleware.ts` became `proxy.ts`; Arcjet guards every mutation when `ARCJET_KEY` is set; PostHog loads only with a key.
- `lib/env.ts` validates the environment once with Zod; a bad value fails `dev`, `build` and `start` with the variable named.
- App shell from the design direction: Barlow fonts, light and dark tokens, top band with wordmark, menu panel, EN/ID switch, sign-in state, sample-data notice, home layout without the map, sign-in, admin stats, not found, forbidden and error pages. Starter files removed.

### What was verified

- `bun run lint`, `bun run type-check`, `bun run test` (unit, component and integration on the local database) and `bun run test:e2e` (Playwright, desktop and phone) pass.
- `bun run build` and `bun run dev` work with no environment variables.

### Left for later parts

- Tests in the pre-commit hook.
- `timestamptz` columns.
- Neon needs `bun run db:migrate` for `0001_integrity_fixes` before the next deploy; it fails if duplicate reviews or reports already exist.

---

## Phase 2: Map & Discovery ✅ COMPLETE

**Date:** 2026-12-20

### What was done

- Place queries (`lib/queries/places.ts`): active places only, filtered by area, category, price tier, minimum rating, cuisine and place tags (categories, tiers and cuisines match any chosen value; tags must all be present). Every search word must appear in the name, area, description or price list. Places come ranked by the Bayesian score, then review count and name, with their average rating, review count and three most-used tags.
- Filters live in the address (`lib/validations/place-filters.ts`), so a filtered view can be shared and survives Back: `/?q=babi+guling&price=lt20k,20-50k&cat=warung&area=Ubud&min=4&cuisine=bali&tag=open_late`. Unknown values are dropped, so old or edited links still open.
- Home map (`components/map/`): a full-screen Leaflet and OpenStreetMap map, loaded in the browser only, 2D and held to Bali. Pins are price-tag pills (the two cheaper tiers filled), stacked by score and grouped into clusters. The band's search box, a Filter panel (bottom sheet on phones, popover on desktop) and four price chips filter the map. Phones get a bottom sheet with peek, list and place modes; desktop gets a left panel. Picking a pin or row opens a place preview that links to `/places/[id]` (a stub until Phase 3). First visits see an opening, remembered in the `ceb_intro` cookie. The locate button asks for location only when pressed.
- The list shows the same results for keyboard and screen-reader users and small screens; a skip link leads to it, and Escape takes focus back to the pin or row that opened a place.
- `NEXT_PUBLIC_MAP_TILE_URL` and `NEXT_PUBLIC_MAP_ATTRIBUTION` switch the tile provider; unset, the map uses OpenStreetMap's standard tiles.

### What was verified

- `bun run lint`, `bun run type-check`, `bun run test` and `bun run test:e2e` pass; `bun run build` works with no environment variables.
- Playwright covers the map on desktop and phone: every place shows as a pin or in a cluster, price chips and the Filter panel filter the map and list and stay in the address, no-match filters can be removed one by one or all at once, search and clearing it, pin to preview to place page, Back closing the preview, keyboard and skip-link journeys, and the first-visit opening.
- Screens checked at 360×640, 390×844 and 1280×800 in light and dark, in English and Indonesian, and with reduced motion.

### Design deviations

- Pins show the price tier instead of being sized or coloured by score (design direction 12.1); the score decides which pin sits on top.
- The farthest zoom is whatever fits all of Bali on screen rather than a fixed 9, and zoom moves in whole steps so tiles meet without seams.
- Not built: the sheet for several places on one spot, swiping a toast away, and exit animations. Motion uses CSS transitions and a small pointer-drag hook instead of the Motion library.

### Left for later parts

- OpenStreetMap's public tile server is for light use; choose a tile provider before a public launch.

---

## Phase 3: Place Submission & Detail ✅ DONE

### What was done

- `/places/[id]`: photos (swipeable strip, full-size viewer) or a category panel, details, price tag, the price board, tags grouped and sorted by count, the rating, reviews sorted by upvotes, a static map, directions and share, `generateMetadata`, a loading skeleton, and not-found and "being reviewed" pages for missing, removed and flagged places.
- `/submit` (sign-in required): pick the spot by moving the map under a fixed pin or with the current location, then name, type, area, price range, price list, cuisines, description and photos. Zod validates on the client and the server, which names the fields at fault. The server action checks the session, writes the place live and the form opens its page with a toast. Arcjet covers the action through `proxy.ts`, like every mutation.
- Photos use Cloudinary signed uploads (`signPhotoUpload`, then a direct upload from the browser) when the three Cloudinary variables are set; otherwise the field says it is not set up.
- `placeSchema` now checks `area` against `AREAS` and cuisines against `CUISINES`.

### What was verified

- Integration tests for the place server action and the place query, unit tests for tag grouping, signing, uploading and the schemas, a component test for the form, and Playwright tests for sign-in, pin, details, new place page, the seeded place page and the not-found page.

### Left for the next part

- Empty slots (`data-slot` attributes) on the place page for the review button and form, reactions, the tag editor, helpful and report buttons, and the report link.
- Usernames are plain text until the profile pages exist.
- A missing place returns HTTP 200 with the not-found page and a `noindex` tag, because `loading.tsx` makes the page stream.
- A rate-limited submit shows the generic "couldn't send" message: Arcjet answers in `proxy.ts` before the action runs, so the form cannot tell it from a network error.

---

## Phase 4: Reviews, Reactions, Tags & Votes ✅ DONE

### What was done

- Server actions: `submitReview` (sign-in, one per person per place, 1-5 stars, up to 3 emoji, optional text, anonymous toggle), `toggleReaction` (signed-out allowed; deduped by account or by a salted hash of the IP address, salt from `IP_HASH_SALT` with a development default), `toggleTag` (sign-in, one per person per tag), `toggleReviewVote` (sign-in, never your own review) and `submitFlag` (anyone; three unresolved reports hide the place or review until an admin decides).
- The place page: review form and button, reactions bar, tag editor in three groups, helpful and report buttons on each review, a report dialog and a "Report this place" link. Reactions, tags and helpful marks update at once and roll back with a toast if saving fails.

### Decisions

- The ranking score is derived from active reviews each time places are listed (`lib/queries/places.ts` with `lib/ranking.ts`); migration 0001 dropped the stored `places.score`. So every caller sees the new order after a review is saved or hidden, and there is nothing to recompute. Reactions do not feed the score, as `computeScore` takes ratings only.
- Reports from signed-out visitors cannot be told apart (no account, no hash is stored), so one visitor can file the three reports that hide a target. Arcjet's rate limit is the only guard.

### What was verified

- Integration tests for every action (dedup, own-review vote, auto-hide, resolved reports), component tests for the rating radiogroup and reactions bar, and a Playwright test of the review flow on desktop and phone.

### Left for later parts

- Photos on reviews, and the admin screen that resolves reports (Phase 6).

---

## Growth run kit ✅ DONE

Part 3 of the growth plan: the six weeks themselves. The site rounds before it (user stories, design, speed,
security, growth changes) were already done and are not repeated. The run needs the captain and real visitors,
so this ships the kit, not results.

- `docs/growth/plan.md`: targets, channels, the weekly routine, the two tests and how to read them.
- `docs/growth/week-1.md` to `week-6.md`: the captain's to-do, three video scripts, captions, an area-list post and a
  WhatsApp text in Indonesian per week, and a readout section to fill in.
- `lib/growth-readout.ts`, `scripts/growth-readout.ts`: totals the weeks against the targets, and reads a site test
  only once each version has its size (`wait` before). Unit tests in `__tests__/unit/growth-readout.test.ts`.

Known and left: with no ads the two tests may not reach their size by week 6 (said in the plan); the weekly
readouts and the case study are written as the weeks happen.

---

## Phases 5 and 6: Profiles and Admin ✅ DONE

### What was done

- `/profile/[username]` (avatar, join date, stats line, Places and Reviews tabs) and `/profile/me` (your own, with sign out and, with Clerk, Manage account). Usernames on the place page and on reviews now link to profiles.
- `/admin` for admins: stats line, a Reports tab (keep or remove, with an Undo toast), a Places tab (search, remove, restore) and a Users tab (make admin, suspend, reinstate). Server actions are in `lib/actions/admin.ts`; each starts with `requireAdmin()`.
- Suspend is one column, `users.suspended` (migration 0002). Suspended people can read and sign out, but `requireUser()` refuses them, so they cannot add places, review, tag or vote. Admins cannot be suspended.

### Decisions

- Roles live only in the database, so `proxy.ts` can only require a signed-in visitor on `/admin`; the admin check is `requireAdmin()` in the page and in every action (a member gets a 403 page).
- Profiles list only active places and active, non-anonymous reviews of active places; the average given is over those listed reviews.
- No `loading.tsx` for `/admin` or `/profile`: streaming would send 200 for the 403 and 404 pages.
- Admin lists are stacked rows on every screen size, not a desktop table.
- The forbidden page now says "This account can't open this page." because suspended members see it too.

### What was verified

- Integration tests: admin actions (access checks, keep, remove, restore, promote, suspend, reinstate) and queries, and the profile query. Playwright: sign-in redirect for `/profile/me`, profile tabs, 404 for unknown usernames, admin tabs, suspend and reinstate.

---

## Phase 7: CI, end-to-end tests and presentation ✅ DONE

**Date:** 2026-12-21

### What was done

- `.github/workflows/ci.yml` runs on pushes to `main` and `stage` and on pull requests, with Bun pinned to 1.3.14 and no secrets. Job one: install with the frozen lockfile, lint, type-check, dead-code check, tests and build. Job two: Playwright on chromium, with the report and traces uploaded when it fails.
- fallow (`bun run dead-code`) checks for unused files and exports; `.fallowrc.json` marks `i18n/config.ts` as an entry because only next-intl's plugin loads it. Its first run found five unused exports, seventeen unused type exports and six unused type aliases, now removed.
- The five critical flows (map and filters, place submission, review submission, sign-in redirects, admin access control) were already covered by Playwright in earlier parts, so no new end-to-end tests were needed.
- README rewritten with screenshots in `docs/screenshots/`, features, an architecture diagram, the stack, the quick start, real services and testing.

### What was verified

- `bun run lint`, `type-check`, `dead-code`, `test` (209 tests), `build` with no environment variables and `test:e2e` (52 tests, desktop and phone) pass.

### Review fixes

- Signed-out reports no longer count toward auto-hide (only distinct signed-in reporters do), admin Keep works on items with fewer than three reports, admins can be demoted (Undo after Make admin), the Clerk webhook validates its payload, and reaction dedupe trusts `x-real-ip` or the last `X-Forwarded-For` entry.
- Photos: the browser sends only a public id; the server checks its shape and builds the resized delivery URL. Each upload signature carries its own server-made public id. Not done: a server-side 5 MB limit, which needs a signed upload preset configured in the Cloudinary account (the browser still checks it).
- A production build with `DATABASE_URL` set fails without `IP_HASH_SALT`; set a random 32+ character value on Vercel before deploying `main`.
- `NEXT_PUBLIC_APP_URL` was removed (nothing read it). `/places/[id]` has no loading skeleton so missing places answer 404.
- Dialogs have an exit animation, reaction buttons are 44px, and the map opening zoom snaps to quarter levels.
- Not split yet: `PlaceForm`, `MapScreen` and other components stay over CLAUDE.md's 50-line limit.
- Spec features cut on purpose: review photos, admin "edit any place", address search on the submit pin step, half-weight reactions in the ranking, pins sized or coloured by score.
- Before merging `stage` into `main`: run `bun run db:migrate` (0001 to 0004) on the production database before main deploys; do not add migrate to the Vercel build while previews may share that database.

### Final check

- Every journey was walked with no environment variables on desktop, in Indonesian and at 390x844: map, filters, search, place page, demo sign-in, submit, review, react, tag, helpful vote, reports, profile, admin keep, remove and undo.
- Fixed: the admin's "Removed." toast and its Undo vanished when the last report left the queue; the "Review posted." toast vanished when the page refreshed after posting; Leaflet's plus-lighter tile blend drew light lines between tiles at quarter-step zooms; the tag editor's Done button showed a plus icon; the admin place search had no visible hint.
- Known and left: report reasons are stored in English, so an Indonesian admin reads them in English; the admin header counts places without removed ones while the Places tab counts all; a review shows its own writer a Report button; "Use this point" on the submit pin step can be pressed before the map has loaded, and that press does nothing.

### Left for later

- Run `bun run db:migrate` (0001 to 0004) on the production database before main deploys.
- `timestamptz` columns.
- Choose a map tile provider before a public launch.

---

## User stories round ✅ DONE

**Date:** 2026-12-21

### What was done

- `docs/user-stories.md`: 23 user stories for visitors, members, admins and developers, each with acceptance criteria and the tests that prove them, and the deliberate differences from the spec. All are resolved.
- Built the three spec features cut earlier: photos on reviews (signed Cloudinary uploads, tiles that open full size), an admin editor for any place's details and spot (`/admin/places/[id]`, Edit in the Places tab), and address or landmark search on the add-a-place map (Nominatim, Bali only, on Enter or the button; `NEXT_PUBLIC_GEOCODER_URL` swaps the provider).
- Gaps found while checking the stories, each fixed with a test that fails without it:
  - Members delete their own review, from the place page or their profile, with its photos, helpful marks and reports; they can then review again. Their own review shows Delete instead of Report.
  - My profile lists the reviews I posted without my name, as Anonymous; other people's view still leaves them out.
  - Admins turn another admin back into a member at any time (Make member); before, only Undo right after Make admin did.
  - Reports from suspended members no longer count toward hiding.
  - Report reasons show in the admin's language, beside the reporter's note as written.
  - Use this point waits for the map to stop after a search or locate, so it never takes the old spot.
  - The place's small map is a labelled figure, so screen readers reach its attribution link.
- Tests: end-to-end journeys for deleting a review, helpful marks, signed-out reactions, three reports hiding a place, removing a review with Undo, editing a place, and making a member an admin and back; an axe accessibility check of 18 screens in light and dark themes on desktop and phone (`e2e/a11y.spec.ts`, with `@axe-core/playwright`), which also checks that no page scrolls sideways; component tests for the photo viewer and the three-emoji limit. Shared Playwright helpers live in `e2e/helpers.ts`.

### What was verified

- `bun run lint`, `type-check`, `dead-code`, `test` (243 tests) and `build` with no environment variables pass.
- `bun run test:e2e` passes (136 tests, desktop and phone), and the whole suite passed ten runs in a row on fresh servers with no retries. The new and edited unit tests passed ten runs in a row.
- A fresh clone with no `.env` file installs, starts with `bun run dev` and serves the map, a place page and the demo sign-in.

### Known and left

- About 40 functions, mostly React components such as `MapScreen`, `PlaceForm` and `PlacePage`, are longer than CLAUDE.md's 50 lines; splitting them is a refactor of its own.
- Deleting a review removes its photo records, but the files stay in the Cloudinary account.
- Reactions are not in the map preview and do not feed the ranking, and pins are not sized by score; see the end of `docs/user-stories.md`.
- Clerk's own sign-in and sign-up pages are not run in tests, since the tests use no real keys.

---

## Design fixes round ✅ DONE

**Date:** 2026-12-21

### What was done

Fixes from a design critique of the phone and desktop screens, most harmful first:

- Map: Near me lists the places in view nearest first and fits the map to the visitor and the five nearest places; outside Bali it shows the whole island and says why. The offline notice now shows when tiles keep failing. A filter moves the map to the places it keeps. Sending a search from the phone's keyboard opens the results; an empty search offers cuisines. The map shows a quiet placeholder while it loads, and tiles overlap by half a pixel so no hairline shows on 2x screens.
- Touch and motion: chips, list buttons, attribution links and the Add a place back arrow get 44 px targets; the filter sheet slides away and drags down like the results sheet, which also drags from the top of its list; the reaction pop is a spring; dismissing the desktop opening folds it up; View place shows a spinner while the page loads.
- Place page: on phones the price list comes right under the title, then Write a review and Directions, then reactions in one row that hides unused counts; a Map link returns to the place on the map. "Prices as of" follows an admin's price edit (new nullable `prices_updated_at` column and migration).
- Forms: the report dialog starts with no reason and Send waits for one; a review without stars says so under the stars and moves focus there; both forms count characters as "35 of 2000"; the photo field is left out when uploads are not set up; hints sit between label and field; a fixed field drops its message at once.
- Add a place: Use this point waits for the map and for a close enough zoom ("Zoom in to place the pin."); the area starts as the one nearest the pin; the pin is one colour on both steps.
- Toasts: on phones, pages that scroll show them at the bottom, so "Review posted." and "Place added." no longer cover the title.
- Tags: Done follows the last group and returns focus to Add tag.
- Profiles: reviews are headed by the place they review; an empty Reviews tab on my profile links to the map.
- Sign-in: the phone band is only as tall as its line, and the demo rows lose their chevrons.
- Admin: each row's actions sit in a menu; ratings carry a star; Suspend offers Undo like Make admin; the stats line counts removed places apart so it adds up to the Places tab, and breaks only between counts.
- An address that cannot be decoded, such as `/profile/%E0%A4%A`, gets the not-found page instead of a bare server error.
- Every function in the app and the browser journeys is within CLAUDE.md's 50 lines, split by job. The address search in browser tests is one shared step (`pinByAddress`).

### What was verified

- `bun run lint`, `type-check`, `dead-code`, `test` (253 tests) and `build` with no environment variables pass.
- `bun run test:e2e` passes (152 tests, 2 skipped by design for one screen size), with new journeys for Near me, the offline notice, filters moving the map, phone search, empty search, the phone place page, an undecodable address, an empty profile and undoing a suspension.
- Each new test, and each edited test whose expectations changed, failed against the code from before the round; tests edited only to follow a changed control passed there, as expected. The new and edited browser tests passed ten runs in a row on fresh servers.
- Before and after screenshots of each changed screen were compared at phone and desktop sizes.

### Known and left

- Opening hours and "open now" (critique item 8) need a product decision and new data; not built.
- The 🍽️ reaction looked faint in the test browser only; changing it would rename a stored reaction value, so it waits for a check on a real phone.
- No `loading.tsx` for the place page: Next.js would then answer a missing place with 200 instead of 404. View place shows a spinner instead.
- The Vitest `describe` blocks are longer than 50 lines; each test inside is shorter, and splitting the groups would only shorten wrappers.

---

## Speed round ✅ DONE

**Date:** 2026-12-21

### How it was measured

- A production build (`bun run build`, then `bun run start` with every service key blank and the demo
  sign-in), measured with Lighthouse 13.9 in its default mobile mode (a mid-range phone on slow 4G: 150 ms
  round trips, 1.6 Mbps, 4x CPU slowdown) in Playwright's Chromium. Three runs per page; the tables show the
  median. Pages: the map at `/` on a first visit, the place page of Warung Nasi Sambal Kebun, and `/submit`
  signed in as a demo member.
- Interaction to Next Paint needs a real interaction, so Total Blocking Time (TBT), Lighthouse's lab stand-in
  for it, is reported instead.
- Next.js 16 builds with Turbopack no longer print first-load sizes, so first-load JavaScript is the gzip size
  of each route's entry chunks, read from the build manifests.

| Page | Score | Largest paint (LCP) | TBT | Layout shift (CLS) | JavaScript sent | All bytes |
|------|-------|---------------------|-----|--------------------|-----------------|-----------|
| Map | 79 → 84 | 4.94 s → 4.37 s | 192 → 127 ms | 0.008 → 0.008 | 416 → 316 KB | 631 → 529 KB |
| Place page | 97 → 100 | 0.91 s → 0.91 s | 207 → 86 ms | 0 → 0 | 404 → 307 KB | 567 → 468 KB |
| Add a place | 87 → 87 | 4.12 s → 4.03 s | 54 → 44 ms | 0.008 → 0.008 | 346 → 295 KB | 499 → 447 KB |

First paint stays at 0.91 s on all three pages. The map pages' largest paint is a map tile.

| Route | First-load JavaScript, gzip |
|-------|-----------------------------|
| `/` | 358 → 260 KB |
| `/places/[id]` | 351 → 256 KB |
| `/profile/[username]`, `/profile/me` | 299 → 248 KB |
| `/submit`, `/admin/places/[id]` | 294 → 244 KB |
| `/admin` | 290 → 239 KB |
| `/sign-in`, `/sign-up`, not found | 283 → 232 KB |

### What was done

- The schemas the browser runs (the search band's filters, the place form, the address search) use Zod Mini,
  which takes about 50 KB off every route. Server-only schemas stay on full Zod.
- The Motion library is gone, about 45 KB on the map and place pages. The phone sheets follow a drag with a
  transform and slide back with the Web Animations API; the reaction pop is a CSS scale transition on a
  sampled spring curve. Reduced motion skips both, as before.
- The map and the pin step start downloading Leaflet's chunk as soon as their module runs, not after the page
  hydrates, and the map pages open the tile server's connection early. With the smaller scripts above, the
  map's largest paint comes 0.57 s sooner.
- The place page's small map renders only within 200 px of the screen. On a 390 to 412 px wide phone it sits
  just under the fold of a typical place, so it still loads at once there; on a smaller phone, or under a
  longer price list, it waits for a scroll.
- Review photo tiles, 72 px wide, ask Cloudinary for a 216 px square instead of the 1200 px photo. On
  Cloudinary's public sample image that is 13.5 KB instead of 49 KB.
- Migration 0004 adds indexes for the map's area, cuisine (GIN) and tag filters, a person's places and reviews,
  and a place's and a review's photos. The unique keys already cover reviews, tags and reactions by place,
  and helpful marks by review. On a 30,000-place sample in the local database, Postgres uses each one: photo lookups go
  from 11 to 14 ms to under 0.4 ms, profile lookups from 7 to 13 ms to under 1 ms, and the filtered map
  list from 83 to 177 ms to 69 to 149 ms (it still reads every review of the places it keeps).

### Decisions

- Fonts stay preloaded: all four files (Barlow 400, 500 and 600, Barlow Condensed 700) style text above the
  fold on every page, and with `display: swap` they never hold back the first paint.
- No cross-request cache for read queries. Pages answer in 10 to 60 ms here, each request already reads a
  place or profile once through React's `cache`, and every write revalidates the pages it changes. A shared
  cache would outlive a deploy on Vercel's data cache, and a restart in sample-data mode, serving data of an
  older shape or from a database that no longer exists; its gain, skipping database round trips for signed-out
  map visits, cannot be measured without a real database.
- No component moved to the server: the read-only parts of each page are server components already, and every
  client component handles input.
- Clerk stays in every page's JavaScript (about 55 KB). The layout wraps the app in `ClerkProvider` and its keys
  are read at run time, so the build cannot leave it out when they are blank.
- No first-load budget check in CI: Next.js 16 with Turbopack prints no sizes, so a check would need a script
  reading Next.js's internal build manifests, more than a few lines and tied to an internal format.

### What was verified

- `bun run lint`, `type-check`, `dead-code`, `test` (258 tests) and `build` with no environment variables pass,
  and each commit of the round passes lint, type-check and tests on its own.
- `bun run test:e2e` passes (154 tests, 4 skipped by design for one screen size), with new phone journeys that
  drag the results sheet open and back to a peek, and drag an open place's sheet closed.
- Each new test failed against code it should reject: the small map test on the old always-drawn map, the
  photo tile test on the old full-size tiles, and the drag tests on builds whose sheet did not follow the
  finger, did not slide back, or did not close. The new tests passed ten runs in a row.

### Known and left

- The map's largest paint is still about 4.4 s on slow 4G: the first tiles wait for the page's scripts, then
  Leaflet's chunk, then the tiles.
- Dragging the results sheet up from its peek moves it at 30% of the finger's speed: the drag reads the
  sheet's resting place from a computed `translate` of `calc(100% - 88px)`, which it cannot parse, so it treats
  the sheet as already at the top. The sheet still opens on release. This predates the round.
- Clerk's own script, loaded from Clerk in production, is not measured here.

---

## Security round ✅ DONE

**Date:** 2026-12-21

### Findings and fixes

| # | Severity | Where | Finding | Fix | Test that fails without the fix |
|---|----------|-------|---------|-----|---------------------------------|
| 1 | Critical | `package.json`, `bun.lock` | `bun audit` listed 64 advisories: 6 critical (Next.js remote code execution in image optimization, `next/og` and `use cache`; Vite's development server), 19 high (Next.js proxy bypass, request forgery and denial of service; Zod memory exhaustion; PostCSS file disclosure; sharp's image libraries; DOMPurify; nanoid; Browserslist; source-map-js; launch-editor), 30 moderate and 9 low. | Next.js 16.2.7 → 16.5.3, Zod 4.6.7, PostHog 1.467.2, Arcjet 1.17.0, Vitest 4.1.12, and refreshed transitive packages. Two remain, see Known and left. | `bun audit`: no high or critical advisory left; the whole suite and build pass on the new versions. |
| 2 | Medium | `proxy.ts` | The proxy skipped every path ending in a file extension, but a server action posted to `/places/<id>.css` still ran, without Arcjet's rate limit, bot check and shield. | The proxy runs on every path except Next.js's own `/_next/` files. | `__tests__/unit/proxy.test.ts` › "runs on paths that look like files, because a dynamic page still answers them" |
| 3 | Medium | `lib/actions/auth.ts` | Open redirect: the demo sign-in's return address accepted `/\t/evil.example`, which a browser reads as `https://evil.example/`. | The address is parsed the way a browser parses it and only a path on this site is kept; anything else returns to `/`. | `__tests__/integration/auth.test.ts` › "never redirects to another site" |
| 4 | Medium | `next.config.ts`, `lib/security-headers.ts` | No Content-Security-Policy, framing protection or other security headers; `X-Powered-By` named the framework. | Every response sends a Content-Security-Policy built from the configured services, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy`; `X-Powered-By` is off. | `e2e/security.spec.ts` › "every page answers with the security headers and without naming its framework", "a script on the page cannot send data to a site the policy does not name", "no page, not even one on this site, can show the app inside a frame"; `__tests__/unit/security-headers.test.ts` |
| 5 | Low | `lib/actions/places.ts`, `lib/actions/reviews.ts`, `lib/cloudinary.ts` | Any id of the right shape could be attached as a photo, including another person's upload or an id this app never signed. | A photo id carries a code made with the Cloudinary secret from the uploader's account and a fresh nonce; adding a place or review checks it against the person adding it. | `__tests__/integration/place-actions.test.ts` › "refuses a photo another member uploaded" |
| 6 | Low | `app/api/webhooks/clerk/route.ts` | A signed `user.deleted` event's id was not validated, so it could name a demo account. | The id must be a Clerk user id (`user_…`); anything else answers 400 and changes nothing. | `__tests__/integration/clerk-webhook.test.ts` › "answers 400 and deletes nothing when a signed user.deleted names an account Clerk does not own" |
| 7 | Low | `app/admin/page.tsx` | The admin search read `q` without validation; a repeated `q` arrived as a list and crashed the page with a 500. | Zod reads `q`; anything but one string is no search. | `e2e/security.spec.ts` › "an admin link that repeats the place search opens the admin page" |

### Checked and sound

- Every server action checks the session itself: admin actions call `requireAdmin()`, writes call
  `requireUser()`, and only reactions, reports, the language switch and the demo sign-in accept signed-out
  visitors, on purpose. The admin pages call `requireAdmin()` too; the proxy only redirects.
- Every action input, route parameter and webhook body passes Zod; `z.object` drops fields it does not name,
  so a request cannot set its own author, role or status.
- Deleting a review checks its author, a helpful mark refuses your own review, and admin edits need the admin
  role from the database. Ids are UUIDs checked by Zod.
- The demo sign-in is off in a production build unless `DEMO_MODE=true`, and `DEMO_MODE=true` beside Clerk keys
  stops the app (`__tests__/unit/env.test.ts`, `__tests__/integration/auth.test.ts`).
- A production build with `DATABASE_URL` refuses to start without `IP_HASH_SALT`. Without a database, the
  salted hashes live only in the in-memory database and never leave the process.
- The Clerk webhook verifies Svix signatures and answers 503 while its secret is unset.
- User text reaches the page only through React's escaping; map pins escape names with `escapeHtml`; there is
  no `dangerouslySetInnerHTML` and no `console` call in the app.
- No secret reaches the browser: a production build with made-up values for every key had none of the secret
  values in `.next/static` or in the prerendered pages, while the public Clerk key was there.
- Uploads are signed on the server for JPEG, PNG and WebP only, one fresh id per signature; a place or review
  takes at most five photos.

### Decisions

- The Content-Security-Policy allows inline scripts: Next.js writes its page data as inline scripts, and a nonce
  would need every page rendered per request. The policy is fixed when the app is built, so a deploy picks up a
  newly set service key. Development adds `'unsafe-eval'` for React's debugging tools.
- Clerk's sources (its Frontend API from the publishable key, Cloudflare's challenge, its fraud checks on any
  port and its images) are allowed only with Clerk keys; Cloudinary's only with its keys; PostHog's
  `*.posthog.com` or a self-hosted address only with its key.
- `frame-ancestors 'none'`: nothing in the app frames its own pages.
- `Referrer-Policy: strict-origin-when-cross-origin`, not `no-referrer`: OpenStreetMap's tile usage policy asks
  web pages to send a referrer.

### What was verified

- `bun run lint`, `type-check`, `dead-code`, `test` and `build` with no environment variables pass; each commit
  passes lint, type-check and tests on its own.
- `bun run test:e2e` passes, including the new security journeys on desktop and phone.
- Each new test failed against the code before its fix (the proxy matcher, the redirect, the headers, the photo
  code, the webhook id and the admin search), and the new tests passed ten runs in a row.

### Known and left

- `bun audit` still lists esbuild 0.18 (one moderate, one low advisory) inside `@esbuild-kit/core-utils`, which
  `drizzle-kit` 0.31.10, the latest, pulls in. Both advisories concern esbuild's development server, which
  `drizzle-kit` never starts.
- The browser checks the 5 MB photo limit; Cloudinary's upload API has no signed size limit, so the server-side
  ceiling is the Cloudinary plan's own per-file cap (10 MB on the free plan).
- While `bun run dev` runs without Clerk keys, Clerk's keyless setup actions are reachable; they create a
  throwaway Clerk development instance that this app never uses. Production builds cannot reach them.
- Vercel's preview toolbar loads from `vercel.live`, which the policy does not allow.
- Signed-out reactions trust the `x-real-ip` or last `X-Forwarded-For` header, which Vercel sets; behind
  another host, a visitor who can set those headers can react more than once.

---

## Final check round ✅ DONE

**Date:** 2026-12-21

### What was done

- Ran the whole gate, then started the app with no environment variables and walked all 23 stories in
  `docs/user-stories.md` as a person would: in English and Indonesian on a 390x844 phone, and in English on
  desktop, with a screenshot of every screen.
- Breaks found and fixed, each with a test that fails without the fix:
  - My profile listed the reviews I posted without my name but did not say so; their rating line now ends
    with Anonymous (`e2e/review.spec.ts` › "reviewing a place: sign in, rate, post, then react and tag").
  - The report queue showed a reported review by its text alone, so a review without text was an empty link
    with no place. Each review now links to its place by name and quotes its text when it has any
    (`__tests__/components/report-queue.test.tsx` › "names the place of each reported review and quotes the
    review's text when it has any", `__tests__/integration/admin-actions.test.ts`, `e2e/admin.spec.ts`).
  - A phone map test could fail at random: once the map closed in on the search results, the result's pin
    matched the list row's name. The test now reads the row from the list.
  - `next dev` wrote an untracked `AGENTS.md` into every clone; `agentRules: false` and
    `experimental.agentUpgrade: false` in `next.config.ts` turn that off.
  - Light lines still ran between map tiles at most zooms. The half-pixel overlap used `scale`, which also
    scales Leaflet's inline tile positions, so the tiles moved apart by as much as they grew. Each tile now
    grows 2px through its minimum width and height (`app/map.css`). With solid test tiles, no line shows in
    any of 32 zoom and screen-density states, against thousands of line pixels before
    (`e2e/map-tiles.spec.ts`).

### What was verified

- `bun run lint`, `type-check`, `dead-code`, `test` (271 tests) and `build` with no environment variables pass;
  each commit passes lint, type-check and tests.
- `bun run test:e2e` passes: 167 tests on desktop and phone, 5 phone-only tests skipped on desktop.
- Starting the app with one Clerk key, a MySQL database address, two of three Cloudinary values, demo mode
  beside Clerk keys, or a production database without `IP_HASH_SALT` stops it with the variable named.
- A fresh clone with no `.env` file installs, starts with `bun run dev`, serves the map, a place page, a profile
  and the demo sign-in from the sample data, and leaves `git status` clean.

### Known and left

- On a phone, a pin at the edge of the fitted map can sit partly under the locate button or the chips, or be
  cut by the screen edge; it is still listed in the results.
- An unknown `area` in a shared link is kept as a filter, so the map shows no places with a chip to remove it.
- In development only, Escape on the map preview returns focus to the page instead of the pin; the production
  build returns it to the pin.

---

## Growth site changes ✅ DONE

Part 1 of the growth plan, on top of the finished app. Already there and left alone: the fixed area list (a
validated enum), the Directions button, the share button, the Indonesian and English messages.

### What was done

- Every page lives under `/en` or `/id` (next-intl, prefix always, no locale cookie). A bare address follows the
  browser's language and falls back to Indonesian. Each page names its translation with hreflang.
- Place pages at `/<locale>/places/<name>-<area>` (a unique `places.slug`, backfilled by migration 0005); the old id
  address redirects to it. Links, share URLs, the sitemap and the structured data use the slug.
- Area pages at `/areas/<slug>`: cheapest price range first, price chips, a small map, a last-updated line, schema.org
  `CollectionPage` data with `servesCuisine`, a generated link-preview image, and noindex below 3 places (the sitemap
  follows the same rule). The menu links every area page. The sitemap and robots file are empty or closed on a
  sample-data copy; a Search Console tag comes from an env var; a place without a photo gets a generated preview.
- A labelled WhatsApp share (`wa.me`) that replaces the share icon for half the visitors while the share test is on.
  Both share paths tag the link `utm_source=share`.
- PostHog in cookieless `always` mode. Browser events: `place_opened`, `directions_tapped`, `share_tapped`,
  `area_page_viewed`, `filter_used`; `page_view` is PostHog's own. Server events (a plain request to PostHog's capture
  endpoint, no extra package): `signed_up`, `place_added`, `review_added`. A coarse region (`bali`, `indonesia`,
  `abroad`) from the host's headers, and the language, ride on every browser event. The tests assign versions on the
  server from a hash of address and browser (no cookie, the fallback the plan allows for cookieless flags) and send
  them as `$feature/home-view` and `$feature/share-button`.
- A privacy page in both languages.
- Sample places load only outside production or with `ALLOW_SAMPLE_DATA=true`; `db:seed` refuses without it.

### What was verified

- `bun run type-check`, `bunx biome check .`, `bun run dead-code` and `bun run test` (unit, integration and component
  tests) pass; the full Playwright run (all projects, production build) passes.
- The browser run points the site at a local stand-in for PostHog (`e2e/posthog-stand-in.mjs`) and checks that the
  events leave the browser and the server: `place_opened` with its source (share tag, area page, direct), `$pageview`
  with region, language and share tag, `directions_tapped`, `share_tapped`, `area_page_viewed`, `filter_used`, and
  `review_added` sent by the server. Browser events carry `$process_person_profile: false`; the site sets no cookie
  of its own and no local or session storage for PostHog.
- Each new or edited test was run once against code it should reject and failed there (breaking the share tag,
  slug rules, the area threshold, the robots key, the first-load queue, the in-app path, the conflict target and
  others).
- Not covered: Clerk sign-in redirects (no keys in the test run) and the real PostHog service.

### Known and left

- Visitors behind one shared address and browser model share a test version; the two arms can drift from half and
  half on mobile networks.
- The area list stays at CHEB-2's 22 areas, not the plan's ten.
- `signed_up` carries no link tags: cookieless mode keeps nothing from the visit that could reach the server after
  sign-in. Server events use a plain request to PostHog's capture endpoint, because `posthog-node` needs a newer
  `@posthog/core` than the lockfile holds.
- Profile, admin and review links still use the place's id; the id address redirects to the slug.
- Run `bun run db:migrate` (0005, which adds and fills `places.slug`) on the production database before main deploys.

---

## Phases

| Phase | Focus | Status |
|-------|-------|--------|
| 1 | Foundation | Done |
| 2 | Map & Discovery | Done |
| 3 | Place Submission & Detail | Done |
| 4 | Reviews, Reactions, Tags & Votes | Done |
| 5 | User Profiles | Done |
| 6 | Admin Dashboard | Done |
| 7 | CI + E2E Tests + presentation | Done |
| — | User stories round | Done |
| — | Design fixes round | Done |
| — | Speed round | Done |
| — | Security round | Done |
| — | Final check round | Done |
| — | Growth site changes | Done |
