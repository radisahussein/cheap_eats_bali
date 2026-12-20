# Cheap Eats Bali

A community map of cheap places to eat in Bali, in English and Indonesian.

## Quick start

You need [Bun](https://bun.sh) 1.3 or later. No accounts, keys or `.env` file are needed.

```bash
bun install
bun run dev
```

Open <http://localhost:3000>. Without any environment variables the app runs in zero-config mode:

- **Database:** an in-memory Postgres ([PGlite](https://pglite.dev)) with the real migrations and about 30 fictional sample places, reviews and demo users. It resets every time the server restarts. A notice under the top bar says the data is sample data.
- **Sign-in:** a demo sign-in at `/sign-in` where you pick one of the demo accounts. `admin_demo` is an admin and can open `/admin`.
- **Rate limiting, bot protection and analytics** are off.
- **Map:** OpenStreetMap's standard tiles, which suit development and light use. Set `NEXT_PUBLIC_MAP_TILE_URL` and `NEXT_PUBLIC_MAP_ATTRIBUTION` to use another tile provider.

Each service switches on when its variables are set in `.env.local`; see [`.env.example`](.env.example). The demo sign-in is never available when Clerk keys are set, and a production build only offers it with `DEMO_MODE=true`.

## Using a real database

Set `DATABASE_URL` to a Neon Postgres connection string, then:

```bash
bun run db:migrate   # create or update the tables
bun run db:seed      # optional: add the fictional sample data
```

`db:seed` skips rows that already exist, so running it twice is safe. Do not seed a production database: the sample places are made up.

## Checks

```bash
bun run lint         # Biome
bun run type-check   # TypeScript
bun run test         # Vitest unit, component and integration tests (local database)
bun run test:e2e     # Playwright, against a production build with no keys
bun run build
```

Before the first `test:e2e` run, install the browser with `bunx playwright install chromium`.
