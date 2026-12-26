# Cheap Eats Bali — User stories

Every story the product must satisfy, grouped by who it serves. Each story lists acceptance criteria a
tester can check by hand and the automated tests that prove them. A story is **resolved** when its
criteria pass in the running app and automated tests cover it.

## How to check

- Run the app with no `.env` file: `bun install`, then `bun run dev`, and open <http://localhost:3000>.
  It uses a local database filled with 30 fictional places, the demo sign-in and OpenStreetMap tiles.
- Sign in at `/sign-in` as a demo account: `@ayu_demo`, `@komang_demo`, `@wayan_demo`, `@putu_demo` or
  `@rizky_demo` (members) or `@admin_demo` (the admin). The local database starts fresh on every restart.
- Run the tests: `bun run test` (unit, component and integration, under `__tests__/`) and
  `bun run test:e2e` (Playwright on desktop and phone sizes, under `e2e/`, against a production build
  with every service key blank).
- Tests are named below as `file` › "test name".

## Summary

| # | Story | Who | Status |
|---|-------|-----|--------|
| 1 | Find cheap places to eat on a map of Bali | Visitor | Resolved |
| 2 | Filter the map and search by name or keyword | Visitor | Resolved |
| 3 | Preview a place from its pin or list row, and open its page | Visitor | Resolved |
| 4 | Read a place's details, photos, prices, tags, rating and reviews | Visitor | Resolved |
| 5 | React to a place with an emoji without an account | Visitor | Resolved |
| 6 | Report a wrong or abusive place or review | Visitor | Resolved |
| 7 | Switch between English and Indonesian, and keep the choice | Visitor | Resolved |
| 8 | Use every screen on a phone, with a keyboard and with a screen reader | Visitor | Resolved |
| 9 | View any member's public profile | Visitor | Resolved |
| 10 | Share a place or a filtered map by its link | Visitor | Resolved |
| 11 | Sign in or sign up, and sign out | Member | Resolved |
| 12 | Add a new place with a map pin, details and photos | Member | Resolved |
| 13 | Write a review with stars, emoji, text, photos and an optional anonymous name | Member | Resolved |
| 14 | Tag a place | Member | Resolved |
| 15 | Mark another member's review as helpful | Member | Resolved |
| 16 | See and manage my own profile and history | Member | Resolved |
| 17 | Work the report queue, with undo | Admin | Resolved |
| 18 | Edit, remove or restore any place | Admin | Resolved |
| 19 | Manage users: make admin, make member, suspend, reinstate | Admin | Resolved |
| 20 | See site stats | Admin | Resolved |
| 21 | Run the app from a fresh clone with no setup, and have CI check every change | Developer | Resolved |
| 22 | Switch on each real service with its environment variables alone | Developer | Resolved |
| 23 | Trust that every change to data is checked | Developer | Resolved |

Stories 1 to 9 and 11 to 21 come from the product brief; 10, 22 and 23 come from the design spec and
the code. Where the build differs from the spec on purpose, see [Differences from the spec](#differences-from-the-spec).

---

## Visitor (no account)

### 1. Find cheap places to eat on a map of Bali

As a visitor, I want to see cheap places to eat on a map of Bali, so that I can find one near me.

Acceptance criteria:

1. The map page (`/en/map`, `/id/map`) is a full-screen map of Bali. Its heading says how many places are in view, and a notice
   says the places are sample data when no database is set.
2. Every listed place shows on the map as a price pin, or inside a cluster that names how many places it holds.
3. Pins show the price tier as text; the two cheaper tiers are filled, the pricier ones outlined.
4. Places with many good reviews rank above a place with one perfect review; the rank decides which pin sits on top.
5. A first visit opens with a short introduction once; it does not come back after a reload.
6. Near me lists the places in view nearest first and fits the map to the visitor and the nearest places;
   outside Bali the map shows the whole island and says why.
7. When the map's tiles keep failing, a notice says the map can't load.

Proved by:

- `e2e/shell.spec.ts` › "the map shows the layout shell, the place count and the sample-data notice"
- `e2e/home.spec.ts` › "the home page shows the pitch, the live counts, the area chips and how the ranking works", "old map links with filters answer a permanent redirect to the same query under /map"
- `e2e/map.spec.ts` › "the map shows every listed place, as a price pin or inside a cluster"
- `e2e/map.spec.ts` › "first-time visitors see the opening once"
- `e2e/map.spec.ts` › "Near me lists the nearest places first", "Near me outside Bali says so and keeps every place on the map", "the map says it can't load when its tiles keep failing"
- `__tests__/unit/geo.test.ts` › "orders sample places from a spot in Canggu by how far they are"
- `__tests__/unit/markers.test.ts` › "fills the two cheaper tiers and outlines the pricier ones", "grow at 10 and at 50 places"
- `__tests__/unit/ranking.test.ts` › "ranks forty reviews averaging 4.8 above a single 5-star review", "lets a low rating pull a place below an unreviewed one"
- `__tests__/integration/place-queries.test.ts` › "returns every place once, ranked by Bayesian score, then by review count and name"

Status: resolved.

### 2. Filter the map and search by name or keyword

As a visitor, I want to narrow the map by area, price range, minimum rating, category, cuisine and place
tags, and to search by name or keyword, so that I only see places that suit me.

Acceptance criteria:

1. The price chips (<20K, 20–50K, 50–100K, 100K+) filter the map and the list at once.
2. The Filter panel offers area, category, price range, minimum rating, cuisine and place tags; its button
   says how many places match before it closes.
3. Categories, price tiers and cuisines match any chosen value; place tags must all be present; the minimum
   rating includes places exactly at it.
4. Searching a dish or a name finds places whose name, area, description or price list holds every word, in
   any order and case.
5. When nothing matches, the page says so; removing one filter, or Clear all filters, brings places back.
   A search that finds nothing offers cuisines to try instead.
6. A filter moves the map to show every place it keeps, as a search does.
7. Sending a search from the phone's keyboard opens the results list.

Proved by:

- `e2e/map.spec.ts` › "a price chip filters the map and the list, and the address keeps the filter"
- `e2e/map.spec.ts` › "filters that match nothing say so, and removing one brings places back"
- `e2e/map.spec.ts` › "Clear all filters returns to the whole map"
- `e2e/map.spec.ts` › "searching by dish finds places across Bali, and clearing the search restores the map"
- `e2e/map.spec.ts` › "a filter moves the map to show every place it keeps", "sending a search from the phone's keyboard opens its results", "a search that finds nothing offers cuisines to try instead"
- `__tests__/components/filter-bar.test.tsx` › "writes each choice in the panel to the address", "counts the matching places on the button that closes the panel", "clears the panel's filters but keeps the search and the price chips"
- `__tests__/integration/place-queries.test.ts` › "filters by area", "matches any chosen category and any chosen price tier, and both together", "keeps places whose average rating reaches the minimum, 4.5 included", "matches any chosen cuisine", "needs every chosen place tag", "searches names, descriptions and price lists, ignoring case and word order", "treats % and _ in a search as plain characters", "returns nothing when the filters match no place"

Status: resolved.

### 3. Preview a place from its pin or list row, and open its page

As a visitor, I want a quick look at a place before opening it, so that I can compare places fast.

Acceptance criteria:

1. Pressing a pin, or a row in the list, opens a preview with the name, category, area, price tier, three
   lines of the price list and the top tags; distance shows once the visitor shares their location.
2. The preview links to the place page and hands directions to a maps app at the place's spot.
3. Back, the phone's X or the desktop's back link closes the preview.
4. Keyboard users open a place from its pin with Enter, and Escape puts focus back on that pin. A skip link
   leads to the list, whose rows open the same places.
5. On a phone the list and the open place are sheets that follow a finger: dragging the list's top opens it
   or lowers it back to a peek, and dragging an open place down closes it.

Proved by:

- `e2e/map.spec.ts` › "a pin opens the place's preview, Back closes it, and View place opens its page"
- `e2e/map.spec.ts` › "keyboard users open a place from its pin, and Escape takes them back to it"
- `e2e/map.spec.ts` › "the skip link leads to the list, whose rows open the same places"
- `e2e/map.spec.ts` › "on a phone the results sheet follows a finger up to open and down to peek", "on a phone the open place's sheet closes when dragged down"
- `__tests__/components/place-preview.test.tsx` › "names the place with its category, area, distance and price tier", "shows three rows of the price board and links to the rest on the full page", "lists the place's top tags", "links to the place page and hands directions to a maps app at the place's coordinates", "closes from the phone's X and the desktop's back link, and shares from its button"
- `__tests__/unit/geo.test.ts` › "measures Lapangan Renon in Denpasar to Sanur beach as about 4.5 km"

Status: resolved.

### 4. Read a place's details, photos, prices, tags, rating and reviews

As a visitor, I want everything about a place on one page, with the most helpful reviews first, so that I
can decide whether to go.

Acceptance criteria:

1. The place page shows the name, category, area, price tier, price list, description, a small map,
   directions, the rating and the review count.
2. Tags sit in their groups (Vibe, Amenities, Practical), most-used first, each with its count.
3. Reviews are sorted by helpful marks, then newest; an anonymous review shows "Anonymous", never the name.
4. The rating counts only reviews that are live.
5. Photos show in upload order, a review's photos as small squares; pressing one opens it full size, and
   Escape or Close ends it.
6. A place that does not exist, or was removed, shows a not-found page; a place hidden by reports says it is
   being reviewed.
7. On a phone the price list comes right under the title, and a Map link opens the place on the map again.
8. "Prices as of" shows when an admin last changed the price range or list, or else the day the place was added.

Proved by:

- `e2e/submit.spec.ts` › "the place page shows the price board, tags by count and reviews"
- `e2e/submit.spec.ts` › "a place that does not exist shows the not-found page"
- `e2e/map.spec.ts` › "on a phone the place page leads with its prices and links back to the map"
- `__tests__/integration/place-edit.test.ts` › "dates the price list to an admin's price edit, and keeps the date through other edits"
- `e2e/admin.spec.ts` › "three members' reports hide a place until the admin keeps it" (the "being reviewed" page)
- `__tests__/integration/place-detail.test.ts` › "returns the place with its submitter, rating, review count and tags most-used first", "sorts reviews by upvotes, then newest, and hides the name of an anonymous review", "returns place photos in upload order", "returns a flagged place, but nothing for a removed or unknown one"
- `__tests__/integration/place-queries.test.ts` › "counts only active reviews in the rating"
- `__tests__/unit/place-tags.test.ts` › "puts each tag in its group, most-used first, and leaves out empty groups"
- `__tests__/components/photos.test.tsx` › "opens a place photo full size from the strip, and Escape closes it", "shows a review's photos as small squares, and the full photo only in the viewer"
- `__tests__/components/mini-map.test.tsx` › "draws no map while it is far from the screen", "draws the map with its attribution once it nears the screen"

Status: resolved. The sample data has no photos and uploads need Cloudinary, so photos are checked by the
tests above rather than in the zero-config app.

### 5. React to a place with an emoji without an account

As a visitor, I want to react to a place with an emoji without signing up, so that I can say how it was in
one tap.

Acceptance criteria:

1. The place page offers six reactions: Fire, Worth it, Good, Not good, Meh and Big portions. A reaction shows
   its count only once someone has used it.
2. Pressing one raises its count at once and marks it pressed; pressing it again takes it back.
3. After a reload the reaction is still the visitor's own.
4. If saving fails, the old count comes back and a message says so.
5. One reaction per emoji per person: by account when signed in, otherwise by a salted hash of the network
   address, which is never stored in plain.

Proved by:

- `e2e/review.spec.ts` › "a visitor without an account reacts with an emoji, and it is still theirs after a reload"
- `__tests__/components/community.test.tsx` › "shows the new count at once and keeps it when the save works", "puts the old count back and says so when the save fails", "shows no count on a reaction nobody has used until it is pressed"
- `__tests__/integration/community-actions.test.ts` › "lets a signed-out visitor react once per emoji and toggles it off the second time", "stores a salted hash, never the address, and tells two addresses apart", "ignores an address the visitor put first in X-Forwarded-For", "dedupes a signed-in person by account, wherever they connect from", "rejects an emoji outside the set"

Status: resolved.

### 6. Report a wrong or abusive place or review

As a visitor, I want to report a place or review that is wrong or abusive, so that an admin can fix it.

Acceptance criteria:

1. "Report this place" on the place page, and Report on each review, open a dialog with a reason and an
   optional note. Anyone can send it, signed in or not. A member's own review offers Delete instead. The
   dialog starts with no reason chosen, and Send waits for one.
2. Three open reports from different signed-in members hide the place or review until an admin decides.
   Visitors then see "This place is being reviewed."; a hidden review leaves the place's rating.
3. One person's repeated reports count once. Reports from signed-out visitors, from suspended members and
   reports an admin already closed never count toward hiding.
4. A reason that is too short, or a target that does not exist, is refused.

Proved by:

- `e2e/admin.spec.ts` › "three members' reports hide a place until the admin keeps it"
- `e2e/review.spec.ts` › "reviewing a place: sign in, rate, post, then react and tag" (reports a review)
- `e2e/a11y.spec.ts` › "the report dialog passes the accessibility checks and fits the screen" (opened by a signed-out visitor)
- `__tests__/components/community.test.tsx` › "sends nothing until a reason is chosen, then sends that reason"
- `__tests__/integration/flag-actions.test.ts` › "hides a place at the third unresolved report from different people, and not before", "counts one person's repeat reports once", "takes reports from signed-out visitors", "never hides anything on signed-out reports alone, however many arrive", "ignores resolved reports when counting", "does not count a suspended member's report toward hiding", "hides a review at three reports and it leaves the place's rating", "rejects a reason that is too short and a target that does not exist"

Status: resolved.

### 7. Switch between English and Indonesian, and keep the choice

As a visitor, I want the site in English or Indonesian, so that I can read it in my language.

Acceptance criteria:

1. EN and ID buttons sit in the top band (in the menu on phones); the current language is marked pressed.
2. Choosing ID switches every screen to Indonesian and sets the page language; a reload keeps the choice.
3. A first visit follows the browser's preferred language, and English when it names neither.
4. Every message exists in both languages with the same placeholders.

Proved by:

- `e2e/shell.spec.ts` › "the language choice switches to Indonesian and survives a reload"
- `__tests__/components/language-switch.test.tsx` › "marks the current language as pressed, labelled in its own language", "submits the chosen language"
- `__tests__/unit/locale.test.ts` › "uses the saved language choice first", "falls back to the browser language when nothing valid is saved", "honours the browser's order of preference", "uses English when neither the cookie nor the browser names a supported language"
- `__tests__/unit/messages.test.ts` › "have the same keys in English and Indonesian", "use the same placeholders in both languages"
- `__tests__/components/report-queue.test.tsx` › "shows each report's reason in the admin's language, beside the reporter's own note"

Status: resolved.

### 8. Use every screen on a phone, with a keyboard and with a screen reader

As a visitor on a phone, using a keyboard or a screen reader, I want every screen to work for me.

Acceptance criteria:

1. Eighteen screens pass axe's WCAG 2.2 A and AA checks (names, roles, labels, contrast, landmarks) in light
   and dark themes, at desktop and phone sizes, and none scrolls sideways: the opening, the map, the filter
   panel, a preview, a place page, the review form, the report dialog, sign-in, both steps of adding a place,
   a profile, my profile, the three admin tabs, the place editor, the forbidden page and the not-found page.
2. Every end-to-end journey also runs at phone size (390 × 844, touch).
3. Keyboard users reach the list by a skip link, open places from pins, close menus and dialogs with Escape
   and get focus back where they were; star ratings move with the arrow keys.
4. A form with mistakes lists each one as a link to its field and moves focus to that list.
5. On a phone, a confirmation raised far down a long page shows at the bottom of the screen, clear of the title.

Proved by:

- `e2e/a11y.spec.ts` › each "<screen> passes the accessibility checks and fits the screen", in the light theme and dark theme groups
- the `phone` and `submit-phone` projects in `playwright.config.ts`, which run every journey in `e2e/`
- `e2e/map.spec.ts` › "keyboard users open a place from its pin, and Escape takes them back to it", "the skip link leads to the list, whose rows open the same places"
- `e2e/shell.spec.ts` › "Escape closes the menu and puts focus back on its button"
- `e2e/review.spec.ts` › "a toast raised at the bottom of the place page shows in view"
- `__tests__/components/community.test.tsx` › "marks the chosen star and moves the choice with the arrow keys"
- `__tests__/components/place-form.test.tsx` › "lists every missing field, links to it, focuses the summary and sends nothing"
- `__tests__/unit/markers.test.ts` › "hides its text from screen readers; the marker carries the full name"

Status: resolved.

### 9. View any member's public profile

As a visitor, I want to see what a member added and wrote, so that I can judge their taste.

Acceptance criteria:

1. Usernames on places and reviews link to `/profile/<username>`.
2. A profile shows the avatar, username, join date, a stats line with places, reviews and the average rating
   given, and Places and Reviews tabs. Each review there is headed by the place it reviews, linking to it.
3. Anonymous and removed reviews, and removed places, never appear; the average follows what is listed.
4. An unknown username, or an address that cannot be read, shows the not-found page.

Proved by:

- `e2e/profile.spec.ts` › "anyone can read a profile: stats, places and reviews tabs", "an unknown username shows the not-found page", "an address that does not decode shows the not-found page"
- `__tests__/integration/profile.test.ts` › "lists the places a person added and the average of their reviews", "is null for a username nobody has", "leaves out anonymous and removed reviews, and the average follows what is listed"

Status: resolved.

### 10. Share a place or a filtered map by its link

As a visitor, I want to send a friend the place or the map view I am looking at.

Acceptance criteria:

1. Filters and search live in the address, such as `/?price=lt20k&cat=warung`; reloading or sharing it opens
   the same view, and an old or edited link still opens with the values it does not know dropped.
2. An open preview adds `place=<id>` to the address, so Back closes it and the link opens it.
3. The preview's Share button shares the place page.

Proved by:

- `e2e/map.spec.ts` › "a price chip filters the map and the list, and the address keeps the filter"
- `e2e/map.spec.ts` › "a pin opens the place's preview, Back closes it, and View place opens its page"
- `__tests__/unit/place-filters.test.ts` › "reads every filter from a shared link", "drops values it does not know, so an old or edited link still opens", "round-trips every filter through the address"
- `__tests__/components/place-preview.test.tsx` › "closes from the phone's X and the desktop's back link, and shares from its button"

Status: resolved.

---

## Member (signed in)

### 11. Sign in or sign up, and sign out

As a member, I want to sign in to add and review places, and sign out when I am done.

Acceptance criteria:

1. With Clerk's keys set, `/sign-in` and `/sign-up` show Clerk, and Clerk's webhook keeps accounts in step.
   Without them, `/sign-in` lists the demo accounts and `/sign-up` leads there.
2. A signed-out visitor who opens a page that needs an account is sent to sign in and lands back on that page;
   sign-in never sends anyone to another site.
3. A production build turns the demo sign-in off unless `DEMO_MODE=true`.
4. Sign out, from the menu or my profile, returns to the signed-out state.

Proved by:

- `e2e/shell.spec.ts` › "signed-out visitors to the admin page sign in and land back on it", "the menu lists Admin for admins, and signing out returns to signed-out state"
- `e2e/profile.spec.ts` › "signed-out visitors to my profile sign in and land back on it"
- `__tests__/integration/auth.test.ts` › "signs in a seeded demo user and returns to the page they asked for", "never redirects to another site", "keeps the query of the page it returns to", "ignores a cookie that names someone who is not a demo user", "is impossible in a production build without DEMO_MODE=true", "works in a production build with DEMO_MODE=true", "signs out by clearing the cookie"
- `__tests__/unit/proxy.test.ts` › "sends signed-out visitors of signed-in pages to sign in and back"
- `__tests__/unit/env.test.ts` › "uses Clerk whenever its keys exist", "offers the demo sign-in in development without Clerk keys", "turns sign-in off in a production build unless DEMO_MODE=true"
- `__tests__/integration/clerk-webhook.test.ts` › "stores a user once even when Clerk delivers user.created twice", "applies user.updated to the username and avatar", "rejects a bad signature and writes nothing"
- `__tests__/components/nav-menu.test.tsx` › "offers sign-in instead of profile and sign-out when signed out", "signs a demo user out through a form"

Status: resolved for the demo sign-in. Clerk's own pages are not run in tests, because the tests use no
real accounts or keys; the switch to Clerk and its webhook are covered above.

### 12. Add a new place with a map pin, details and photos

As a member, I want to add a place I love, so that others can find it.

Acceptance criteria:

1. Add a place asks a signed-out visitor to sign in first and returns to the form.
2. The spot is chosen by moving the map under a fixed pin, by the current location, or by searching an
   address or landmark in Bali and picking a result. Search runs on Enter or the search button only, and
   says when nothing matches or the search fails. Use this point waits until the map has loaded, stopped
   moving and is close enough in to place the pin; until then it says to zoom in.
3. The details form takes name, category, area, price range, price list, up to five cuisines and a
   description; every missing or wrong field is named next to it, its message goes as soon as the answer is
   fixed, and a spot outside Bali is refused. The area starts as the one nearest the pin and follows a moved
   pin until the member picks one.
4. With Cloudinary set, up to five JPG, PNG or WebP photos of up to 5 MB each upload through signed uploads.
   Without it, the photo field is left out.
5. The place goes live at once, opens on its own page with a confirmation, and appears on the member's profile.

Proved by:

- `e2e/submit.spec.ts` › "submitting a place: sign-in, address search, pin, details, then the new place page"
- `__tests__/components/address-search.test.tsx` › "lists what it finds and moves the map to the one picked", "says when nothing in Bali matches, in the visitor's language", "tells people to move the map themselves when the geocoder fails"
- `__tests__/unit/geocode.test.ts` › "asks for at most five results inside Bali, in the visitor's language", "leaves out a result outside Bali", "refuses an answer that is not a list of places"
- `__tests__/components/place-form.test.tsx` › "lists every missing field, links to it, focuses the summary and sends nothing", "sends the trimmed place with its spot and opens the new page", "puts a field error the server found next to its field", "allows five cuisines at most", "leaves the photo field out when Cloudinary is not set up, and offers it when it is", "drops a field's message as soon as its answer is valid, and keeps it while it is not", "starts on the area nearest the pin, follows a moved pin, and keeps the person's own pick", "counts the description as the review form does"
- `__tests__/unit/geo.test.ts` › "names each sample place's own area from its spot"
- `__tests__/integration/place-actions.test.ts` › "sends a signed-out person to sign in and writes nothing", "writes the place live under the signed-in person, with the name trimmed", "names every invalid field and writes nothing for a pin outside Bali", "builds photo addresses on the server and refuses ids this app did not sign", "signs for a signed-in person only when Cloudinary is set up"
- `__tests__/unit/upload-photo.test.ts` › "posts the file with the signed fields and resolves with the stored photo", "accepts JPG, PNG and WebP up to 5 MB only"
- `__tests__/unit/validations.test.ts` › "rejects coordinates far from Bali", "rejects Banyuwangi in East Java, just across the strait"
- `__tests__/integration/profile.test.ts` › "lists the places a person added and the average of their reviews"

Status: resolved.

### 13. Write a review with stars, emoji, text, photos and an optional anonymous name

As a member, I want to share how a place was, so that others know what to expect.

Acceptance criteria:

1. Write a review asks a signed-out visitor to sign in and returns to the place.
2. Stars (1 to 5) are required; up to three emoji, text and photos are optional, and "Post without my name"
   posts it as Anonymous. Posting without stars says so under the stars and moves focus to them. Without
   Cloudinary the photo field is left out.
3. Posting adds the review at once, raises the review count, moves the place's rating and rank, and says
   "Review posted."; Write a review then disappears, since each member reviews a place once.
4. Review photos show as tiles under the text and open full size.
5. A place being reviewed by an admin takes no new reviews.

Proved by:

- `e2e/review.spec.ts` › "reviewing a place: sign in, rate, post, then react and tag"
- `__tests__/components/review-form.test.tsx` › "keeps three emoji at most, and a fourth press changes nothing", "uploads a chosen photo and posts it with the review", "leaves the photo field out when this copy has no Cloudinary", "says a rating is missing under the stars, moves focus to them, and drops the message once one is chosen"
- `__tests__/components/community.test.tsx` › "chooses a star by click"
- `__tests__/components/photos.test.tsx` › "opens a review's photo full size, and the close button ends it"
- `__tests__/integration/community-actions.test.ts` › "sends a signed-out person to sign in", "saves the review and moves the place's rating and rank on the map", "refuses a second review of the same place and keeps the first", "refuses a place that is being reviewed"
- `__tests__/integration/review-photos.test.ts` › "keeps the photos on the review, with addresses built on the server, and off the place's own photos", "writes no review when photo upload is not set up, or for an id this app did not sign"

Status: resolved. Photos need Cloudinary, so they are checked by the tests above rather than in the
zero-config app.

### 14. Tag a place

As a member, I want to tag a place with what it offers, so that people can filter for it.

Acceptance criteria:

1. Add tag opens the tags in three groups: Amenities, Vibe and Practical. Done follows the last group and
   puts focus back on Add tag.
2. Pressing a tag adds it to the place in its group; pressing it again takes it back. Each member counts once
   per tag, and only listed tags are accepted.
3. Signed-out visitors are asked to sign in.

Proved by:

- `e2e/review.spec.ts` › "reviewing a place: sign in, rate, post, then react and tag"
- `__tests__/integration/community-actions.test.ts` › "sends a signed-out person to sign in", "adds a tag once per person, counts several people, and removes it on the next press", "rejects a tag that is not in the list"
- `__tests__/unit/place-tags.test.ts` › "keeps the spec's order for tags with the same count"
- `__tests__/components/community.test.tsx` › "puts Done after the last toggle, and Done closes the editor and returns to Add tag"

Status: resolved.

### 15. Mark another member's review as helpful

As a member, I want to mark a review that helped me, so that the best reviews rise to the top.

Acceptance criteria:

1. Signed out, Helpful leads to sign-in.
2. Signed in, Helpful on another member's review counts once and stays marked after a reload; pressing it
   again takes it back.
3. A member cannot mark their own review, and anonymous reviews show no Helpful to their writer.

Proved by:

- `e2e/review.spec.ts` › "a member marks another member's review helpful, and it stays marked until they take it back"
- `e2e/review.spec.ts` › "reviewing a place: sign in, rate, post, then react and tag" (no Helpful on one's own review)
- `__tests__/integration/community-actions.test.ts` › "refuses a vote on your own review", "counts one vote per person and takes it back on the second press", "refuses a review that does not exist"

Status: resolved.

### 16. See and manage my own profile and history

As a member, I want my places and reviews in one place, and to take back a review I regret.

Acceptance criteria:

1. `/profile/me` asks a signed-out visitor to sign in, then shows the member's places and reviews, with Sign
   out (and Manage account when Clerk is set).
2. My own view also lists the reviews I posted without my name, shown as Anonymous; others never see them there.
3. Delete on my own review, on the place page or my profile, asks to confirm; Keep it changes nothing. After
   Delete review, the review, its photos, helpful marks and reports are gone, a confirmation shows, and I can
   write a new review of that place.
4. A member cannot delete another member's review, nor one an admin removed.
5. With no reviews yet, my Reviews tab links to the map to find a place to review.

Proved by:

- `e2e/profile.spec.ts` › "signed-out visitors to my profile sign in and land back on it", "my profile with no reviews leads to the map to find a place to review"
- `e2e/review.spec.ts` › "reviewing a place: sign in, rate, post, then react and tag", "a member deletes their own review, from the place page or their profile, and may review again"
- `__tests__/integration/profile.test.ts` › "lists your own anonymous reviews to you, without your name on them"
- `__tests__/integration/review-delete.test.ts` › "takes back the writer's review with its helpful marks and reports, so they can write a new one", "refuses another member's review and sends a signed-out visitor to sign in", "leaves a review an admin removed, so the writer cannot wipe it and post again"

Status: resolved.

---

## Admin

### 17. Work the report queue, with undo

As the admin, I want to decide on each reported place or review, so that the map stays trustworthy.

Acceptance criteria:

1. `/admin` opens on Reports. Each item shows whether it is a place or review, the place's name (for a
   review, the place it is on and the start of its text), the number of reports, whether it was hidden
   automatically, each reason in the admin's language with the reporter's own note, and who reported it.
2. Keep shows the item again and closes its reports, even with fewer than three reports; it never brings back
   an item that was removed.
3. Remove takes the item off the site and closes its reports; Undo in the confirmation restores it, even
   when the queue is now empty.
4. Members get a page saying the admin pages are for admins only, and every admin action refuses them.

Proved by:

- `e2e/admin.spec.ts` › "the admin page opens on reports, and a place search with no match says so"
- `e2e/admin.spec.ts` › "three members' reports hide a place until the admin keeps it"
- `e2e/admin.spec.ts` › "the admin removes a reported review, and Undo brings it back"
- `e2e/shell.spec.ts` › "a member who opens the admin page is told it is for admins only"
- `__tests__/components/report-queue.test.tsx` › "keeps the Undo toast after removing the last report empties the queue", "names the place of each reported review and quotes the review's text when it has any", "shows each report's reason in the admin's language, beside the reporter's own note"
- `__tests__/integration/admin-actions.test.ts` › "sends a signed-out visitor to sign in and changes nothing", "refuses a member with a 403 and changes nothing", "keeps a hidden place: it shows again and leaves the queue", "keeps a place that is still on the map with fewer than three reports", "does not bring a removed place back when an admin keeps it", "removes a reported review and closes its reports, then restores it"

Status: resolved.

### 18. Edit, remove or restore any place

As the admin, I want to correct or take down any place, so that wrong details do not mislead people.

Acceptance criteria:

1. The Places tab lists every place with its status and searches by name. Each row's actions (Edit, and
   Remove or Restore) sit in its menu.
2. Edit opens the place's details and spot in the same form members use; the spot can be moved or searched.
   Save changes returns to the list with "Changes saved.", and the place page shows the new details and spot
   while keeping who added it.
3. Remove takes the place off the map and its page; Restore brings it back.
4. Wrong details, a spot outside Bali or an unknown place change nothing and say why.

Proved by:

- `e2e/admin.spec.ts` › "the admin edits a place's details and spot, then removes and restores it"
- `__tests__/integration/place-edit.test.ts` › "lets an admin change every detail and the spot of any place, keeping who added it", "refuses a member and a signed-out visitor, and changes nothing", "names the fields at fault and changes nothing for a spot outside Bali", "says so for a place that does not exist"
- `__tests__/integration/admin-actions.test.ts` › "removes a place from the map and restores it from place management", "refuses to restore a place that was never removed, and a made-up id"

Status: resolved.

### 19. Manage users: make admin, make member, suspend, reinstate

As the admin, I want to choose who helps moderate and stop people who abuse the site.

Acceptance criteria:

1. The Users tab lists each person with their role, places, reviews and join date.
2. Make admin gives a member the admin pages; Make member, on any other admin, takes them away. The admin's
   own row offers neither, and an admin is never suspended.
3. Suspend stops a member adding places, reviewing, tagging, voting and opening account pages, while they can
   still read and sign out; their reports stop counting. Reinstate gives it all back.
4. Make admin and Suspend each offer Undo in their confirmation. Each row's actions sit in its menu.

Proved by:

- `e2e/admin.spec.ts` › "the admin makes a member an admin and back, suspends and reinstates them, and can undo a suspension"
- `__tests__/integration/admin-actions.test.ts` › "promotes a member to admin, who can then open admin pages", "demotes an admin back to member, but never yourself", "suspends a member, who is then refused account pages, and reinstates them", "never suspends an admin"
- `__tests__/integration/flag-actions.test.ts` › "does not count a suspended member's report toward hiding"

Status: resolved.

### 20. See site stats

As the admin, I want the size of the site and the open work at a glance.

Acceptance criteria:

1. The admin page heading shows places, with removed ones counted apart so the line adds up to the Places
   tab, then reviews, users and open reports; open reports stand out when there are any.
2. The users list counts each person's places and reviews without removed ones.

Proved by:

- `__tests__/integration/admin-queries.test.ts` › "counts the seeded places, reviews and users with no open reports", "counts removed places apart from the rest, counts flagged ones, and counts open reports"
- `__tests__/integration/admin-actions.test.ts` › "counts each user's places and reviews without removed ones"

Status: resolved.

---

## Developer

### 21. Run the app from a fresh clone with no setup, and have CI check every change

As a developer, I want to clone and run the app with no keys, and to know every change is checked.

Acceptance criteria:

1. In a fresh clone with no `.env` file, `bun install` and `bun run dev` start the app on a local database
   with the migrations applied and the sample data loaded; `bun run build` works too.
2. The demo sign-in works in development, and the tests need no service keys.
3. CI runs on pushes to `main` and `stage` and on pull requests, with no secrets: lint, type-check, dead-code
   check, unit, component and integration tests, the build, then Playwright on desktop and phone sizes.
4. The pre-commit hook runs lint and the type-check.

Proved by:

- `__tests__/integration/local-db.test.ts` › "starts with the migrations applied and the sample data loaded", "can seed again without duplicating anything"
- `__tests__/unit/env.test.ts` › "accepts an empty environment", "treats blank values as unset"
- `__tests__/unit/seed.test.ts` › "is the same every time it runs", "has demo users with exactly one admin"
- `playwright.config.ts`, which builds and starts the app with every service key blank for all of `e2e/`
- `.github/workflows/ci.yml` and `.husky/pre-commit`

Status: resolved.

### 22. Switch on each real service with its environment variables alone

As a developer, I want each real service to take over when its keys are set, and a wrong setting to stop
the app with a clear message.

Acceptance criteria:

1. Setting `DATABASE_URL` uses Neon; the Clerk keys switch sign-in to Clerk; the three Cloudinary values turn
   on photo upload; `ARCJET_KEY` turns on rate limits and bot protection; `NEXT_PUBLIC_POSTHOG_KEY` starts
   analytics; the map tiles and the address search each have their own address variable.
2. A missing partner value (one Clerk key alone, two of three Cloudinary values), a database address that is
   not Postgres, demo mode beside Clerk keys, or a production database without `IP_HASH_SALT` stops dev,
   build and start with the variable named.
3. Admin rights come from the database's role column, whichever sign-in is used.
4. Every page's Content-Security-Policy allows a service's addresses only when its variables are set.

Proved by:

- `__tests__/unit/env.test.ts` › "accepts a Neon connection string", "names the missing Clerk key when only one is set", "rejects a database URL that is not Postgres", "requires IP_HASH_SALT in production once a database is set", "rejects DEMO_MODE=true next to Clerk keys", "requires all three Cloudinary values together", "uses Clerk whenever its keys exist"
- `__tests__/components/analytics.test.tsx` › "starts PostHog with the configured key and host", "does nothing without a key"
- `__tests__/unit/arcjet.test.ts` › "allows everything and never creates an Arcjet client", "checks every mutation, such as a server action POST"
- `__tests__/unit/cloudinary.test.ts` › "signs a fresh public id, the allowed formats and the timestamp the way Cloudinary checks them"
- `__tests__/unit/geocode.test.ts` › "keeps a provider's own query parameters, such as a key"
- `__tests__/integration/auth.test.ts` › "lets the admin through, based on users.role in the database"
- `__tests__/unit/security-headers.test.ts` › "lets a page with no services load only from this site, the OpenStreetMap tiles and the address search", "allows Clerk, Cloudinary and PostHog once their keys are set", "allows a self-hosted PostHog by its own address", "follows a tile and address search provider set in the environment"

Status: resolved.

### 23. Trust that every change to data is checked

As a developer, I want every write to check who is asking and what they send, so that the data stays sound.

Acceptance criteria:

1. Every server action that writes checks the session first: signed-out people are sent to sign in, members
   are refused admin actions, and suspended members are refused writes.
2. Every input passes a Zod schema before the database; the database itself refuses a second review by the
   same person and ratings outside 1 to 5.
3. With `ARCJET_KEY`, every mutation is rate limited (429) and checked for bots and attacks (403), whatever its
   path; reads and signed webhooks pass.
4. Photo addresses are built on the server from ids it signed for the person attaching them; the browser never
   chooses what gets shown, and nobody attaches another person's upload.
5. Every page sends a Content-Security-Policy, refuses to be framed and keeps scripts from sending data to
   sites the policy does not name.

Proved by:

- `__tests__/unit/arcjet.test.ts` › "answers 429 when the rate limit is hit and 403 for other denials", "skips reads and signed webhooks"
- `__tests__/unit/proxy.test.ts` › "runs on paths that look like files, because a dynamic page still answers them", "runs on pages and skips only Next.js's own files"
- `__tests__/integration/auth.test.ts` › "sends signed-out people to sign in", "forbids a signed-in person who is not an admin"
- `__tests__/integration/admin-actions.test.ts` › "suspends a member, who is then refused account pages, and reinstates them"
- `__tests__/integration/local-db.test.ts` › "refuses a second review by the same person for the same place", "refuses ratings outside 1 to 5"
- `__tests__/unit/validations.test.ts` (every schema)
- `__tests__/integration/clerk-webhook.test.ts` › "answers 400 and writes nothing when a signed event carries malformed user data", "answers 400 and deletes nothing when a signed user.deleted names an account Clerk does not own"
- `__tests__/integration/place-actions.test.ts` › "builds photo addresses on the server and refuses ids this app did not sign", "refuses a photo another member uploaded"
- `e2e/security.spec.ts` › "every page answers with the security headers and without naming its framework", "the map, a place page and the add-a-place map load with nothing blocked", "a script on the page cannot send data to a site the policy does not name", "no page, not even one on this site, can show the app inside a frame", "an admin link that repeats the place search opens the admin page"
- `__tests__/unit/security-headers.test.ts` › "allows eval only in development, where React needs it", "stops sniffing, sends other sites only the origin as referrer and turns off unused device features"

Status: resolved.

---

## Differences from the spec

These were chosen on purpose and are not gaps in the stories above.

- **Reactions in the map preview.** The spec allows reacting from the place page or the map pin popup. Reactions
  live on the place page only; the preview stays a short summary for choosing a place.
- **Reactions in the ranking.** The spec gives reactions half the weight of a review. The rank uses star
  ratings only, because reactions need no account and are deduplicated only by network address, so they are
  easy to inflate.
- **Pins.** The spec sizes or colours pins by score. Pins show the price tier instead, and the score decides
  which pin sits on top.
- **Reports from signed-out visitors.** Anyone can report, but only reports from different signed-in members
  count toward hiding, since signed-out reports cannot be told apart.
- **Editing my profile.** With Clerk, Manage account on my profile opens Clerk's account settings. Demo
  accounts have nothing to edit.
- **Photos when an admin edits a place.** The place editor changes details and the spot; it leaves the place's
  photos as they are.
- **Deleted reviews' photos.** Deleting a review removes its photo records; the files stay in the Cloudinary
  account.
