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

- CI workflow (build step, pinned Bun, tests in the pre-commit hook).
- `timestamptz` columns.
- Neon needs `bun run db:migrate` for `0001_integrity_fixes` before the next deploy; it fails if duplicate reviews or reports already exist.

---

## Phase 2: Map & Discovery 🔜 NEXT

**Before starting Phase 2:**
1. Merge `phase/1-foundation` → `stage`
2. Create `phase/2-map` branch off `stage`
3. Tasks: Place queries, Bali map component, search and filters (the nav and shell are done)

---

## Phases Remaining

| Phase | Focus | Status |
|-------|-------|--------|
| 2 | Map & Discovery (Nav, Queries, Leaflet map) | Pending |
| 3 | Place Submission & Detail | Pending |
| 4 | Reviews, Reactions, Tags & Votes | Pending |
| 5 | User Profiles | Pending |
| 6 | Admin Dashboard | Pending |
| 7 | CI/CD + E2E Tests + Deploy | Pending |
