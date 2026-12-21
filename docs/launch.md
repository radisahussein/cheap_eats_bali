# Going live on your own subdomain

Everything here uses free tiers: Vercel (Hobby), Neon, Clerk, Cloudinary, PostHog and Google Search Console. The site is served at one address of your choosing, written `https://<site-address>` below (for example a subdomain of a domain you already own), so nothing is bought, and there are no ads. The DNS record for it is set up separately from this guide (Vercel shows the record it expects when you add the domain to the project).

## 1. Put your real places in a file

Make `places.json`, a list with one object per place (40 for launch):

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
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET` | Clerk application; the webhook points to `https://<site-address>/api/webhooks/clerk` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project |
| `ARCJET_KEY` | Arcjet |
| `GOOGLE_SITE_VERIFICATION` | Search Console, "HTML tag" method: the `content` value only |
| `IP_HASH_SALT` | Any random string of 16 or more characters |

Leave `ALLOW_SAMPLE_DATA` and `DEMO_MODE` unset: with a database set, sample places never load. Set `NEXT_PUBLIC_SITE_URL=https://<site-address>` so canonical links, the sitemap and link previews use it (without it they use Vercel's own production address).

## 3. Prepare the database, then deploy

With `DATABASE_URL` set in your shell:

```bash
bun run db:migrate
bun run db:import-places places.json
```

Deploy by importing the repository on Vercel and adding that address's host name as its domain. Then add `https://<site-address>` to Search Console as a URL-prefix property, verify with the tag, and submit `/sitemap.xml`.

## 4. Check it

Open the address: the map shows your places and no sample notice, `/sitemap.xml` lists them, `/robots.txt` allows crawling, and a place's Directions button opens the maps app.
