# Going live on your own subdomain

Everything here uses free tiers: Vercel (Hobby), Neon, Clerk, Cloudinary, PostHog and Google Search Console. The site is served at one address of your choosing, written `https://<site-address>` below (for example a subdomain of a domain you already own), so nothing is bought, and there are no ads. The DNS record for it is set up separately from this guide (Vercel shows the record it expects when you add the domain to the project).

## 1. Put your real places in a file

Make `places.json`, a list with one object per place (as many as you have; the first launch had 24):

```json
[
  {
    "name": "Warung Makan Bu Mangku",
    "description": "Nasi campur with lawar and sate lilit, cooked fresh each morning.",
    "lat": -8.5069,
    "lng": 115.2625,
    "area": "Ubud",
    "category": "warung",
    "priceRange": "<20k",
    "priceNotes": "Nasi campur Rp 15.000",
    "cuisineTags": ["bali"]
  }
]
```

`area`, `category`, `priceRange` and `cuisineTags` must be values the site already lists (see `lib/constants.ts`); coordinates must be on Bali. Copy latitude and longitude from the place's pin in your maps app. The importer checks every place first and adds nothing if any is wrong, and running it twice adds nothing new.

## 2. Create the accounts and set the variables on Vercel

| Variable | Where it comes from |
| --- | --- |
| `DATABASE_URL` | Neon: your project's connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET` | Clerk's production instance for `<site-address>` (see below); the webhook points to `https://<site-address>/api/webhooks/clerk` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project |
| `NEXT_PUBLIC_POSTHOG_HOST` | Only for a project on PostHog's EU cloud: `https://eu.i.posthog.com`. The default is the US cloud, and events from an EU project sent there are lost |
| `ARCJET_KEY` | Arcjet |
| `GOOGLE_SITE_VERIFICATION` | Search Console, "HTML tag" method: the `content` value only |
| `IP_HASH_SALT` | Any random string of 16 or more characters |

**Clerk needs its production instance.** Clerk refuses production keys on a `vercel.app` address, and its development keys are capped at 100 users and not meant for a live site. Create the production instance for `<site-address>` in Clerk and add the DNS records it lists (as DNS-only records, never proxied) alongside the site's own record. Never put development keys on the live site. In the production instance, turn off every social sign-in whose own credentials you have not set up (Google, for one, shows an "Access blocked" page until you add your own Google client ID and secret), and set username to required so people pick a name at sign-up; otherwise reviews show a generated `user_` name.

**Map tiles and address search** use OpenStreetMap's public tiles and Nominatim by default. They suit the light traffic of the first weeks; switch before heavy use with `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` and `NEXT_PUBLIC_GEOCODER_URL` (see `.env.example`).

Leave `ALLOW_SAMPLE_DATA` and `DEMO_MODE` unset: with a database set, sample places never load. Set `NEXT_PUBLIC_SITE_URL=https://<site-address>` so canonical links, the sitemap and link previews use it (without it they use Vercel's own production address).

## 3. Prepare the database, then deploy

Use a new, empty Neon database (or a new branch of an empty one). A database that ever ran `db:seed` keeps about 30 sample places, their reviews and demo accounts, one of them an admin, and the site would show them to everyone. If you must reuse a database, first confirm it holds no places.

With `DATABASE_URL` set in your shell:

```bash
bun run db:migrate
bun run db:import-places places.json
```

Deploy by importing the repository on Vercel (or using the project that already exists) and adding that address's host name as its domain. Then add `https://<site-address>` to Search Console as a URL-prefix property, verify with the tag, and submit `/sitemap.xml`.

Variables are read when a deployment is built, so redeploy after you add or change any of them later (the Clerk webhook secret, for example).

## 4. Make yourself the first admin

A new live database has no admin, and only an admin can make one. Sign in to the live site once, then with `DATABASE_URL` set run:

```bash
bun run db:make-admin <your-username>
```

That opens `/admin`, where the report queue and place management live.

## 5. Check it

Open the address: the home page shows the pitch and counts of the places in your file, and Browse the map opens a map that shows only the places from your file (as many as the rows in your file) and no sample notice, `/sitemap.xml` lists them, `/robots.txt` allows crawling, and a place's Directions button opens the maps app. Then add a review with one photo to any place, check the photo shows, and remove the review; this proves sign-in and photo upload work with the live keys. The photo stays in Cloudinary after the review is gone, so delete it from your Cloudinary media library.
