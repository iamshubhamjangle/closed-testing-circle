# Closed Testing Circle

Community web app that organises Android developers into cohorts of 16 for a 15-day Google Play closed-testing cycle. See [docs/requirements.md](docs/requirements.md).

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · TanStack Query · zod · Drizzle ORM + `pg` on Supabase Postgres · better-auth (Google OAuth only) · ESLint

## Routes

- Public: `/` landing, `/blog` and `/blog/[slug]` (content in `src/content/blog.ts`), `/privacy`, `/terms`, `/community-guidelines` (content in `src/content/legal.ts`), `sitemap.xml`, `robots.txt`
- Signed in: `/dashboard` (logo links here), `/my-apps`, `/testing`, `/replacements`, `/profile`. Leaderboard is a Top users card on the dashboard (coming soon).
- Legal text is a draft: have a lawyer review it before launch. Design context is in `PRODUCT.md`.

## Current slice

- Google sign-in (your Google name is your display name; no separate onboarding)
- Shell with tabs Home / My Apps / Testing / Replacements / Leaderboard and Profile in the avatar menu (desktop top tabs, mobile bottom bar)
- My Apps: register and list apps, with shared zod validation (client and server)
- Testing, Replacements and Leaderboard are placeholders. Matchmaking, cohorts, check-ins, feedback and points are not built yet.

## Setup

1. `npm install`
2. `cp .env.example .env.local` and fill in:
   - **Supabase:** `DATABASE_URL` (pooled, port 6543) and optionally `DIRECT_URL` (port 5432, used by migrations).
   - **Google OAuth:** create an OAuth client (Web) in Google Cloud Console with redirect URI `http://localhost:3000/api/auth/callback/google`, then set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
   - **better-auth:** `BETTER_AUTH_SECRET` from `openssl rand -base64 32`.
3. `npm run db:migrate` to apply `drizzle/*.sql`
4. `npm run dev`

## Scripts

`dev`, `build`, `lint`, `typecheck`, `db:generate` (after schema changes), `db:migrate`, `db:push`, `db:studio`.

### Testing cohorts locally

- `npm run db:seed` adds 15 dummy users (`@example.test`), each with an app in matchmaking. With your own app in matchmaking that makes 16 owners, so a cohort forms.
- `npm run db:seed -- --cohort=prep` or `--cohort=day5` (`day1`..`day15`) moves the dummies' cohort to prep or that testing day, with dummy installs, check-ins and threads.
- `DEV_CLOCK_OFFSET_HOURS=30` in `.env.local` moves the cohort clock forward (ignored in production). Restart `npm run dev` after changing it.
- `npm run db:seed:clean` removes the dummies and their cohorts; your own app goes back to matchmaking.

## Notes

- All tables have Row Level Security enabled with no policies, so Supabase's public REST API can't read them. The app connects directly with the Postgres role, which bypasses RLS. Don't add the Supabase anon key to this app without writing policies.
- Android versions are stored as major version numbers (e.g. 10). Extend `MAX_ANDROID_VERSION` in `src/lib/android.ts` as new releases ship.
- Next.js here has `cacheComponents` on; auth-dependent routes stream behind `src/app/loading.tsx`.
- The platform can't certify Google Play opt-in status or guarantee production access; UI copy says so.
