# 19th Episcopal District YPD — Church Locator

React + Vite frontend, deployed on Vercel, with serverless API functions in
`api/`. The database is Neon Postgres with PostGIS for location search.

## Structure

```
src/                 React app (pages, components)
api/                 Vercel serverless functions (Node runtime)
  conferences.js     CRUD for conferences
  areas.js           CRUD for areas
  churches.js        CRUD + search + PostGIS distance/radius search
  statistics.js      Aggregates for the dashboard
database/
  full_setup.sql     Original MySQL dump (source for seed generation)
  postgres/schema.sql  Postgres + PostGIS schema
  postgres/seed.sql    Generated seed SQL (for manual use in Neon SQL Editor)
scripts/
  build-seed.mjs     Rebuilds database/postgres/seed.sql from full_setup.sql
  seed.mjs           Applies schema.sql + seed data to Neon (drops tables!)
```

## Local setup

1. Create a Neon project at <https://console.neon.tech> (free tier is enough).
2. Copy the connection string and create `.env`:

   ```
   DATABASE_URL=postgresql://user:pass@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require
   ```

3. Install and seed the database (this drops and recreates the tables):

   ```bash
   npm install
   npm run seed
   ```

   Alternatively, paste `database/postgres/schema.sql` and then
   `database/postgres/seed.sql` into the Neon SQL Editor.

4. Run locally:

   ```bash
   npm run dev        # vercel dev: serves the API + Vite build
   ```

   For frontend hot reload, run `vercel dev` in one terminal and
   `npm run preview` (after `npm run build`) or `npx vite` in another — Vite
   proxies `/api` to port 3000.

## Deploy to Vercel

1. Push this folder to a Git repository.
2. Import it at <https://vercel.com/new>. Framework preset: Vite.
   Build command `npm run build`, output directory `dist` (already set in
   `vercel.json`).
3. In the Vercel project, open **Storage → Neon** (or the Neon integration)
   and connect a Neon database. This sets `DATABASE_URL` automatically.
   If you connect manually, add `DATABASE_URL` under **Settings → Environment
   Variables**.
4. Deploy. The SPA routes (`/find-church`, `/dashboard`, `/admin`) are
   rewritten to `index.html` by `vercel.json`.

## PostGIS

Neon supports PostGIS and `database/postgres/schema.sql` enables it with
`CREATE EXTENSION IF NOT EXISTS postgis;`.

- `churches.latitude` / `longitude` hold plain numbers for the UI.
- `churches.location` is a `geography(Point, 4326)` column kept in sync by a
  trigger, with a GiST index.
- `GET /api/churches?user_lat=..&user_lng=..&radius=60` uses `ST_DWithin` and
  `ST_Distance` so the radius filter and "nearest first" sort run in the
  database.

For 182 churches, plain Haversine in SQL would also be fast; PostGIS is worth
it here because it adds an indexed radius search and gives a base for future
features such as district boundary polygons or nearest-area lookup.

## API

- `GET /api/conferences[?id=]`, `POST /api/conferences`, `PUT /api/conferences?id=`, `DELETE /api/conferences?id=`
- `GET /api/areas[?id=&conference_id=&search=]`, same CRUD methods
- `GET /api/churches[?id=&conference_id=&area_id=&status=&search=&user_lat=&user_lng=&radius=]`, same CRUD methods
- `GET /api/statistics?type=overview|by_conference|by_area|conference_tree[&conference_id=]`

Note: the admin endpoints have no authentication yet, same as the old app.
Add auth before exposing the Admin Portal publicly.
