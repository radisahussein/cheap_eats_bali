# Cheap Eats Bali

A community map of cheap, local, underrated places to eat in Bali (warungs, food courts and street food), in English and Indonesian, with no ads and nothing to set up.

![The map: price-tag pins, clusters and a ranked list](docs/screenshots/map-desktop.png)

<p>
  <img src="docs/screenshots/preview-desktop.png" alt="A place preview with its price list and tags" width="49%">
  <img src="docs/screenshots/place-desktop.png" alt="A place page with the price board, reactions, location and reviews" width="49%">
</p>
<p>
  <img src="docs/screenshots/map-phone.png" alt="The map on a phone with the bottom sheet" width="30%">
</p>

The screenshots come from the running app in zero-config mode, so the places are the fictional sample data.

## Features

- **Map first:** a 2D map held to Bali, with price-tag pins, clusters and a ranked list beside it (a bottom sheet on phones).
- **Filters in the address:** area, category, price tier, minimum rating, cuisine and tags. A filtered view can be shared and survives Back.
- **Places:** anyone signed in can add a place by moving the map under a pin or searching an address in Bali, with a price list, cuisines and photos.
- **Community:** one review per person with stars, emoji, text and photos, an anonymous option, reactions (even signed out), tags, helpful votes and reports. Members can delete their own reviews. Three open reports from signed-in members hide a place or review until an admin decides.
- **Ranking:** a Bayesian average of review ratings, so one five-star review does not beat fifty good ones.
- **Profiles and admin:** public profiles; an admin page with a report queue, place management (edit, remove, restore) and user management (make admin, make member, suspend, reinstate).
- **English and Indonesian**, each at its own address (`/en`, `/id`) with hreflang links; a bare address follows the browser. `/en` and `/id` are the home page; the map is at `/en/map` and `/id/map`, and old map links with filters (`/en?price=lt20k`) redirect there.
- **Area pages and search:** `/en/areas/ubud` lists one area's places with structured data; a sitemap, robots file, link-preview images and a privacy page come with it.
- **Counting what matters:** PostHog runs cookieless, so there is no banner; it counts the Directions tap above all. Two switches split visitors for the growth plan's site tests.
- **Accessible and mobile first:** keyboard journeys for the map, a skip link to the list, light and dark themes, reduced motion honoured, and an automated accessibility check of every screen.

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React 19, Leaflet map"] --> Proxy["proxy.ts<br/>Clerk session + Arcjet"]
  Proxy --> Pages["App Router<br/>server components"]
  Browser -- "server actions" --> Actions["lib/actions<br/>auth, Zod, rules"]
  Pages --> Queries["lib/queries<br/>Drizzle"]
  Actions --> Queries
  Queries --> DB[("Neon Postgres<br/>or in-memory PGlite")]
  Actions -. signed upload .-> Cloudinary
  Pages --> Auth["lib/auth.ts<br/>Clerk or demo sign-in"]
```

Every service is optional. `lib/env.ts` validates the environment once; `lib/db` picks Neon when `DATABASE_URL` is set and an in-memory PGlite database (real migrations, plus made-up sample places outside production or with `ALLOW_SAMPLE_DATA=true`) otherwise; `lib/auth.ts` picks Clerk when its keys are set and a cookie demo sign-in otherwise. Roles and suspension live in the `users` table, and every admin action starts with `requireAdmin()`.

## Stack

| Part | Why |
| --- | --- |
| Next.js 16 (App Router), React 19 | Server components and server actions keep the client small; `proxy.ts` guards every request. |
| Bun, TypeScript | Fast installs and scripts, strict types end to end. |
| Drizzle ORM, Neon Postgres | Typed queries with no raw SQL, generated migrations, a serverless free tier. |
| PGlite | Postgres in memory, so the app, tests and CI run with no database account. |
| Clerk | Hosted auth and webhooks; the demo sign-in stands in when it is off. |
| Cloudinary | Signed uploads, so photos go from the browser to storage without exposing a key. |
| Arcjet | Rate limit, bot protection and shield on every mutation. |
| PostHog | Product analytics, loaded only with a key. |
| Leaflet, OpenStreetMap, supercluster | A 2D map with free tiles, swappable by two variables. |
| Zod 4 | One schema validates a form on the client and again on the server. |
| next-intl | English and Indonesian messages. |
| Tailwind CSS 4, Lucide | Design tokens in CSS, open-source icons. |
| Biome, Husky, fallow | Lint and format, pre-commit checks, dead-code detection. |
| Vitest, Testing Library, Playwright | Unit, component, integration and end-to-end tests. |

## Quick start

You need [Bun](https://bun.sh) 1.3 or later. No accounts, keys or `.env` file are needed.

```bash
bun install
bun run dev
```

Open <http://localhost:3000>. Without any environment variables the app runs in zero-config mode:

- **Database:** an in-memory Postgres ([PGlite](https://pglite.dev)) with the real migrations and about 30 fictional places, reviews and demo users. It resets whenever the server restarts, and a notice says the data is sample data.
- **Sign-in:** a demo sign-in at `/sign-in` where you pick a demo account. `admin_demo` is an admin and can open `/admin`.
- **Rate limiting, bot protection and analytics** are off.
- **Map:** OpenStreetMap's standard tiles, which suit development and light use.

## Connecting real services

Copy [`.env.example`](.env.example) to `.env.local` and fill in only what you use. Each service switches on when its variables are set:

| Service | Variables | Effect |
| --- | --- | --- |
| Neon | `DATABASE_URL` | Real database. Run `bun run db:migrate`, and optionally `bun run db:seed` for sample data (never on production). To go live with your own places, see [docs/launch.md](docs/launch.md) and `bun run db:import-places`. |
| Clerk | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET` | Real sign-in; the webhook keeps the `users` table in sync. The demo sign-in turns off. |
| Cloudinary | `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Photo uploads. |
| Arcjet | `ARCJET_KEY` | Rate limit, bot protection and shield. |
| PostHog | `NEXT_PUBLIC_POSTHOG_KEY` | Cookieless analytics: nine events, a coarse region from the host's headers, no banner. |
| Site address | `NEXT_PUBLIC_SITE_URL`, `GOOGLE_SITE_VERIFICATION` | Canonical links, the sitemap, link previews and the Search Console tag. |
| Site tests | `EXPERIMENT_HOME_VIEW`, `EXPERIMENT_SHARE_BUTTON` | `on` splits visitors with no cookie; unset shows the current version. |
| Sample places | `ALLOW_SAMPLE_DATA` | A production build without `DATABASE_URL` starts empty; `true` loads the sample places for a demo and keeps it out of search engines. `db:seed` needs it too. |
| Map tiles | `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` | Another tile provider. |
| Address search | `NEXT_PUBLIC_GEOCODER_URL` | Another Nominatim-compatible search for the add-a-place map; unset, OpenStreetMap's Nominatim, for light use. |

A production build without Clerk keys has no sign-in unless `DEMO_MODE=true`, which is meant for public demos only. A bad value stops `dev`, `build` and `start` with the variable named.

Every page sends a Content-Security-Policy that allows each service only when its variables are set. The policy is fixed when the app is built, so rebuild (or redeploy) after setting a service's variables.

## Testing

```bash
bun run lint         # Biome
bun run type-check   # TypeScript
bun run dead-code    # fallow: unused files and exports
bun run test         # Vitest: unit, component and integration (local database)
bun run test:e2e     # Playwright on a production build with every key blank
bun run build
```

Install the browser once with `bunx playwright install chromium`. The end-to-end tests walk the main journeys of visitors, members and admins, plus an axe accessibility check of every screen, on a desktop and a phone viewport. [docs/user-stories.md](docs/user-stories.md) lists each user story with its acceptance criteria and the tests that prove it. GitHub Actions runs all of it on pushes to `main` and `stage` and on pull requests, with no secrets, and uploads the Playwright report when a test fails.

## Growth case study

Can a new community map find its first users in six weeks with no ad budget? This section is the case study of that run. The method and numbers below are fixed; the **Results** table is filled from the six weekly readouts in [docs/growth](docs/growth/plan.md), so nothing in it is an estimate.

**The one number:** Directions taps, a visitor heading out to eat. Target 450 in six weeks from 3,000 visits, with no ads and a free `vercel.app` address. The audience was Bali locals first, in Indonesian.

**What was built first.** Before any promotion the site got what growth needs: `/en` and `/id` addresses with hreflang, about 10 fixed areas with an area page each, a Directions button and a WhatsApp share, link-preview images, a sitemap, cookieless PostHog with nine events (no banner), and a guard so the fictional sample places never show on a live site. Two switches split visitors for site tests.

**The plan.**

| Stage | Target | Share of the stage before |
|---|---|---|
| Visits | 3,000 | |
| Open a place | 1,200 | 40% |
| Directions taps | 450 | 15% of visits |
| Sign-ups | 90 | 3% of visits |
| Add a place or review | 45 | 1.5% of visits |

Channels were short videos (three a week), a weekly area list in Bali groups, friends and WhatsApp, and QR stickers at ten warungs. Area pages for search were expected to pay off later, since new sites take months to rank. Week 1 measured the real rates and the targets were reset once.

**Two site tests,** each read once when it reached its size (95% confidence, 80% power): phone map page, map first or list first, measured by visits that open a place (876 visits per version); place page, share icon or labelled WhatsApp button, measured by share taps per place visit (586 visits per version). If a test had not reached its size by week 6, the honest result is "not enough visitors to tell", not a winner.

### Results

Fill from `bun scripts/growth-readout.ts growth-weeks.json` after week 6. Leave a cell as `not measured` rather than guess.

| Stage | Target | Result | Share of the stage before |
|---|---|---|---|
| Visits | 3,000 | not measured | |
| Open a place | 1,200 | not measured | |
| Directions taps | 450 | not measured | |
| Sign-ups | 90 | not measured | |
| Add a place or review | 45 | not measured | |

- **What moved it:** _best channel by `utm_source`, from the readouts_
- **What did not:** _channels and weeks that fell short of pace_
- **Phone map page test:** _winner, or "not enough visitors to tell"_
- **Share button test:** _winner, or "not enough visitors to tell"_
- **What I would do differently:** _a few lines_

## Status

All seven phases are done, and every user story in [docs/user-stories.md](docs/user-stories.md) is resolved. See [PROGRESS.md](PROGRESS.md) for the detail. Deliberate differences from the original spec are listed at the end of the user stories. Known limits: OpenStreetMap's public tile server and Nominatim are for light use, so switch providers before heavy traffic (see [docs/launch.md](docs/launch.md)); photos need Cloudinary.
