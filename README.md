# 19th Episcopal District YPD — Church Locator

React + Vite frontend, deployed on Vercel, with serverless API functions in
`api/`. The database is Neon Postgres with PostGIS for location search.

## Structure

```
src/                 React app (pages, components, glass UI layer)
api/                 Vercel serverless functions (Node runtime)
  auth.js            Admin sign up, sign in, change password, sign out
  conferences.js     CRUD for conferences
  areas.js           CRUD for areas
  churches.js        CRUD + search + PostGIS distance/radius search
  statistics.js      Aggregates for the dashboard
  _lib/db.js         Neon client + error mapping
  _lib/http.js       JSON, CORS and input helpers
  _lib/auth.js       Password hashing, sessions and the admin guard
database/
  local_church_records.txt  Current church list (names and member counts)
  full_setup.sql     Original MySQL dump (areas and provinces source)
  postgres/schema.sql   Postgres + PostGIS schema, admin tables
  postgres/seed.sql     Generated seed SQL (for manual use in Neon SQL Editor)
scripts/
  data.mjs           Builds the dataset from the dump + church list
  build-seed.mjs     Rebuilds database/postgres/seed.sql
  seed.mjs           Applies schema.sql + seed data to Neon (drops data tables!)
  serve.mjs          Local server for dist/ + API (no Vercel CLI needed)
tests/
  unit.test.mjs      Dataset, password, HTTP helper checks
  api.test.mjs       Live database tests for auth, CRUD, search, stats
  e2e.mjs            HTTP end-to-end checks against the built app
```

## Local setup

1. Create a Neon project at <https://console.neon.tech> (free tier is enough).
2. Copy the connection string and create `.env`:

   ```
   DATABASE_URL=postgresql://user:pass@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require
   ```

   Do not put real credentials in `.env.example`. `.env` is ignored by git.

3. Install, create the tables and load the 5 conferences / 46 areas / 179 churches:

   ```bash
   npm install
   npm run seed
   ```

   `npm run seed` creates the PostGIS extension, all tables (including the
   admin tables) and the data. It drops and recreates the church tables, but it
   keeps the admin account. If the API says `relation "conferences" does not
   exist`, this step has not run on that database yet.

4. Run locally with one command:

   ```bash
   npm run build && npm run serve   # http://127.0.0.1:4173
   ```

   Or `npm run dev` for `vercel dev`, and `npx vite` for frontend hot reload
   (Vite proxies `/api` to port 3000).

## Admin sign-in

- Open `/admin` (or **Sign in** in the navbar).
- When no admin exists, the page asks you to **create the superuser account**.
  The first account created is the only admin. Later visits show sign in only.
- After the first sign in, you must **change your password** before you can
  manage anything.
- Sessions use a random token in an `HttpOnly` cookie (valid 7 days). Passwords
  are stored as salted scrypt hashes.
- The public site and GET endpoints stay open. Every create, update and delete
  on churches, conferences and areas needs a signed-in admin.

## Tests

```bash
npm test             # unit + live database integration tests (20 tests)
npm run test:e2e     # HTTP end-to-end checks (run npm run build first)
```

`npm test` reads `DATABASE_URL` from `.env`, creates temporary test records and
removes them again. It does not leave an admin account behind.

## Deploy to Vercel

1. Push this folder to a Git repository.
2. Import it at <https://vercel.com/new>. Framework preset: Vite.
   Build command `npm run build`, output directory `dist` (already set in
   `vercel.json`).
3. In the Vercel project, open **Storage → Neon** (or the Neon integration)
   and connect a Neon database. This sets `DATABASE_URL` automatically.
   If you connect manually, add `DATABASE_URL` under **Settings → Environment
   Variables**.
4. Run `npm run seed` once against that database (from your machine with that
   `DATABASE_URL` in `.env`), then deploy. The SPA routes (`/find-church`,
   `/dashboard`, `/admin`) are rewritten to `index.html` by `vercel.json`.

## PostGIS

Neon supports PostGIS and `database/postgres/schema.sql` enables it with
`CREATE EXTENSION IF NOT EXISTS postgis;`.

- `churches.latitude` / `longitude` hold plain numbers for the UI.
- `churches.location` is a `geography(Point, 4326)` column kept in sync by a
  trigger, with a GiST index.
- `GET /api/churches?user_lat=..&user_lng=..&radius=60` uses `ST_DWithin` and
  `ST_Distance` so the radius filter and "nearest first" sort run in the
  database.

## API

- `GET /api/auth` → `{ adminExists, authenticated, user }`
- `POST /api/auth?action=signup|login|logout|change-password`
- `GET /api/conferences[?id=]`, `POST/PUT/DELETE /api/conferences` (admin only)
- `GET /api/areas[?id=&conference_id=&search=]`, `POST/PUT/DELETE /api/areas` (admin only)
- `GET /api/churches[?id=&conference_id=&area_id=&status=&search=&user_lat=&user_lng=&radius=]`, `POST/PUT/DELETE /api/churches` (admin only)
- `GET /api/statistics?type=overview|by_conference|by_area|conference_tree[&conference_id=]`
