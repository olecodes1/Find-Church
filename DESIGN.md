# Find-Church — Design, Implementation, Structure and Build Phases

Last updated: 19 December 2026

## 1. Goal

Move the 19th Episcopal District YPD Church Locator from PHP + MySQL to a
modern stack:

- **React** (with Vite) for the user interface.
- **Vercel** for hosting the site and the API.
- **Neon Postgres** for the database.
- **PostGIS** for location search and distance sorting.

Keep all existing features: home page, find church (search, filters,
geolocation, map, church details), dashboard (stats, charts, structure tree)
and admin (create, edit, delete for churches, conferences and areas).

## 2. What the old app does

- PHP pages with Bootstrap 5, vanilla JS, Leaflet and Chart.js.
- MySQL tables: `conferences`, `areas`, `churches`, `conference_provinces`.
- PHP API endpoints with PDO for CRUD, search and statistics.
- Distance search used the Haversine formula in PHP over all rows.
- Data was enriched with locations by an old PHP script. Its logic now lives
  in `scripts/data.mjs`.
- The PHP app had duplicate folders (root and `public/`).

## 3. New architecture

```
Browser (React SPA, hosted on Vercel)
        |
        |  fetch /api/...
        v
Vercel Serverless Functions (Node runtime, api/*.js)
        |
        |  HTTPS query (Neon serverless driver)
        v
Neon Postgres + PostGIS
```

- The site and the API share one Vercel project and one domain.
- The React app is a single-page app. Vercel rewrites unknown routes to
  `index.html`.
- API functions use `@neondatabase/serverless`. Queries run over HTTPS, so no
  connection pool is needed.
- The old PHP app was removed. This repo holds only the new stack.

## 4. Repository structure

```
find-church/
├── index.html                 Vite entry page
├── package.json               scripts: dev, build, seed, build:seed
├── vite.config.js             React plugin; dev proxy /api -> localhost:3000
├── vercel.json                build output, function config, SPA rewrites
├── .env.example               DATABASE_URL example
├── DESIGN.md                  this document
├── README.md                  setup and deploy steps
├── public/
│   └── 19thDistrict.png       logo
├── src/
│   ├── main.jsx               React root, imports CSS and libraries
│   ├── App.jsx                routes: /, /find-church, /dashboard, /admin
│   ├── api.js                 fetch helpers
│   ├── auth.jsx               auth state provider (sign up, sign in, logout)
│   ├── ui.jsx                 alerts, loading overlay, Modal component
│   ├── styles.css             ported theme styles
│   ├── glass.css              glass surface theme layer
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── AdminAuth.jsx      sign up, sign in, forced password change
│   │   ├── ChurchCard.jsx
│   │   └── ChurchModal.jsx    details, mini map, directions link
│   └── pages/
│       ├── Home.jsx
│       ├── FindChurch.jsx
│       ├── Dashboard.jsx
│       └── Admin.jsx
├── api/                       Vercel serverless functions
│   ├── _lib/
│   │   ├── db.js              Neon client, query helper, error mapping
│   │   ├── http.js            CORS, JSON helpers, input parsing
│   │   └── auth.js            password hashing, sessions, admin guard
│   ├── auth.js                admin sign up, sign in, change password, logout
│   ├── conferences.js
│   ├── areas.js
│   ├── churches.js
│   └── statistics.js
├── database/
│   ├── local_church_records.txt  current church list (names and member counts)
│   ├── full_setup.sql         original MySQL dump (areas and provinces)
│   ├── postgres/
│   │   ├── schema.sql         Postgres + PostGIS schema, trigger, admin tables
│   │   └── seed.sql           generated seed SQL
├── scripts/
│   ├── data.mjs               builds dataset from dump + church list
│   ├── build-seed.mjs         writes database/postgres/seed.sql
│   ├── seed.mjs               applies schema + data to Neon
│   └── serve.mjs              local server for dist/ + API
├── tests/
│   ├── unit.test.mjs          dataset, password, HTTP helper tests
│   ├── api.test.mjs           live database API tests
│   └── e2e.mjs                HTTP end-to-end checks
```

## 5. Database design (Postgres + PostGIS)

### Tables

**conferences**

| Column | Type | Notes |
|---|---|---|
| conference_id | integer identity | primary key |
| district_id | integer | default 19 |
| conference_name | text | required |
| conference_president | text | |
| conference_director | text | |
| created_at | timestamptz | default now() |

**areas**

| Column | Type | Notes |
|---|---|---|
| area_id | integer identity | primary key |
| district_id | integer | default 19 |
| conference_id | integer | FK conferences, set null on delete |
| area_name | text | |
| area_president_name | text | |
| area_director_name | text | |
| created_at | timestamptz | default now() |

**churches**

| Column | Type | Notes |
|---|---|---|
| church_id | integer identity | primary key |
| district_id | integer | default 19 |
| conference_id | integer | FK conferences, set null on delete |
| area_id | integer | FK areas, set null on delete |
| local_church_name | text | required |
| local_church_president_name | text | |
| local_church_director_name | text | |
| address, city, province | text | |
| latitude, longitude | double precision | for the UI and plain queries |
| location | geography(Point, 4326) | PostGIS point, set by trigger |
| pastor_name, contact_phone, contact_email | text | |
| members | integer | member count from the local church records |
| status | text | `active` or `inactive`, checked |
| created_at | timestamptz | default now() |

**conference_provinces**

| Column | Type | Notes |
|---|---|---|
| id | integer identity | primary key |
| conference_id | integer | FK conferences, cascade on delete |
| province | text | unique per conference |

A conference can cover many provinces, and a province can belong to many
conferences. This table holds that many-to-many link.

**admin_users** (not dropped by the seed)

| Column | Type | Notes |
|---|---|---|
| admin_id | integer identity | primary key |
| username | text | unique |
| password_hash | text | salted scrypt hash |
| must_change_password | boolean | true after sign up, cleared after first change |
| created_at, updated_at | timestamptz | |

**admin_sessions** (not dropped by the seed)

| Column | Type | Notes |
|---|---|---|
| token_hash | text | SHA-256 of the cookie token, primary key |
| admin_id | integer | FK admin_users, cascade on delete |
| expires_at | timestamptz | 7 days after sign in |
| created_at | timestamptz | default now() |

### PostGIS

- `CREATE EXTENSION IF NOT EXISTS postgis;` runs in `schema.sql`. Neon
  supports PostGIS on all current Postgres versions.
- A trigger (`sync_church_location`) sets `location` from `latitude` and
  `longitude` on insert and update.
- A GiST index (`idx_churches_location`) indexes `location`.
- Distance and radius queries use `ST_Distance` and `ST_DWithin`. The API
  returns `distance_km` and sorts nearest first.
- Why PostGIS: 182 churches are small enough for a plain formula, but PostGIS
  gives an indexed radius search and a base for later features such as
  district boundary polygons or nearest-area lookup. If PostGIS is ever
  removed, the fallback is a Haversine expression in SQL with a bounding-box
  pre-filter.

### Indexes

- GiST on `churches.location`
- btree on `churches.conference_id`, `churches.area_id`, `areas.conference_id`

### Seed data

`scripts/data.mjs` reads `database/full_setup.sql` for conferences, provinces
and areas, then merges the current church list in
`database/local_church_records.txt` (names and member counts). Areas and
location details come from the best matching old row, and the old enrichment
logic (town coordinates, jitter, address, pastor, phone, email) runs again.

Clean-up of the source list: exact repeats are kept once (`C.D Nthoba` appears
twice in East, `Mount Zion` twice in Mokone with the same count). `D.M Robinson`
and `DM Robinson` stay as two churches because their counts differ (65 and 66).

Result:

- 5 conferences
- 9 conference-province links
- 46 areas: Orangia 8 (1,2,3,4,5,6,8,9), Mokone 13, Natal 4, West 10
  (1,2,3,4,5,6,7,9,10,11), East 11
- 179 churches, all with a member count, coordinates, city, province, area and
  contact details (East 48, Mokone 59, Natal 14, Orangia 26, West 32)

`npm run build:seed` writes `database/postgres/seed.sql`.
`npm run seed` applies `schema.sql` and then inserts the data into Neon and
advances the identity sequences. Warning: this drops existing tables.

## 6. API design

All endpoints are Vercel functions. They return JSON and use snake_case field
names, so the old UI data shapes stay the same.

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/conferences` | GET, POST | list (with counts and provinces), create |
| `/api/conferences?id=N` | GET, PUT, DELETE | read, update, delete |
| `/api/areas` | GET, POST | list (with counts), create |
| `/api/areas?id=N` | GET, PUT, DELETE | read, update, delete |
| `/api/churches` | GET, POST | search/list, create |
| `/api/churches?id=N` | GET, PUT, DELETE | read, update, delete |
| `/api/statistics?type=...` | GET | dashboard data |
| `/api/auth?action=signup\|login\|logout\|change-password` | POST | admin account and sessions |
| `/api/auth` | GET | sign-in state and whether an admin exists |

All `POST`, `PUT` and `DELETE` requests for conferences, areas and churches need
a signed-in admin session cookie (otherwise 401). Reads stay public.

### Query parameters

- `conferences`: `id`
- `areas`: `id`, `conference_id`, `search` or `q`
- `churches`: `id`, `conference_id`, `area_id`, `status`, `city`, `province`,
  `search` or `q`, `user_lat` (or `lat`), `user_lng` (or `lng`), `radius` (km)
- `statistics`: `type=overview|by_conference|by_area|conference_tree`,
  optional `conference_id` for `by_area`

### Rules

- Auth: first sign up is allowed only when no admin exists (else 403).
  Password needs at least 8 characters and must differ from the username.
  After sign up, `must_change_password` is true until the password is changed.
- `POST` and `PUT` for churches check that the conference and area exist and
  that the area belongs to the chosen conference.
- Church status must be `active` or `inactive`.
- Deleting a conference that still has areas returns 409 with a clear message.
- Deleting an area that still has churches returns 409.
- Database errors map to JSON: FK/unique conflicts to 409, other errors to 500.
- CORS headers are set. OPTIONS requests return 200.
- Input values are cleaned; `latitude` and `longitude` are parsed as numbers.

### Responses

- List endpoints return arrays.
- Create returns `{ id, message }` with status 201.
- Update and delete return `{ message }`.
- Errors return `{ error }`.

## 7. Frontend design

### Routes

| Path | Page |
|---|---|
| `/` | Home |
| `/find-church` | Find Church |
| `/dashboard` | Dashboard |
| `/admin` | Admin Portal |

`vercel.json` rewrites non-API paths to `index.html`.

### Shared UI

- `UIProvider` holds toast alerts and the loading overlay.
- `AuthProvider` holds the sign-in state and auth calls.
- `AdminAuth` gates the Admin page: sign up when no admin exists, sign in,
  then forced password change before the management tables appear.
- `Modal` is a plain React modal (no Bootstrap JS dependency).
- Bootstrap 5 CSS, Bootstrap Icons, Leaflet CSS and Chart.js are installed
  with npm.
- `glass.css` is a glass theme layer loaded after `styles.css`. It changes
  surfaces only (frosted cards, blurred navbar and headers, soft gradient
  background, rounded inputs), and keeps the same layout and class names.
- Church cards, the church details modal and the admin table show the member
  count.

### Pages

**Home**
- Hero, feature cards, conference cards loaded from `/api/conferences`.
- Link to filtered church list per conference.

**Find Church**
- Filters: keyword, conference, area, radius, geolocation button.
- Area list follows the selected conference.
- URL parameters seed the state (`conference_id`, `area_id`, `search`,
  `lat`, `lng`).
- Views: cards, split, map.
- Leaflet map with custom pins, user position marker and popups.
- Church card opens `ChurchModal` with details, mini map and Google Maps
  directions link.

**Dashboard**
- Stat cards from `/api/statistics?type=overview`.
- Chart.js bar and doughnut charts for conferences.
- Conference summary table.
- Area bar chart with conference filter.
- Collapsible conference -> area -> church tree.

**Admin**
- Tabs: Churches, Conferences, Areas.
- Filter controls per table.
- Create and edit forms in modals.
- Delete confirmation modal.
- After each change, data reloads from the API.

## 8. Build phases

### Phase 1 — Foundation and migration (done)
- [x] Read and document the old PHP app.
- [x] Move the PHP app out of the way. It is now removed.
- [x] Create the Vite + React project and routing.
- [x] Add Bootstrap, Icons, Leaflet and Chart.js as npm packages.
- [x] Add `vercel.json` with build settings and SPA rewrite.

### Phase 2 — Database (done)
- [x] Write Postgres schema with PostGIS, trigger, admin tables and indexes.
- [x] Port the enrichment logic to Node.
- [x] Merge the local church records list (member counts, 179 churches).
- [x] Generate seed SQL from the original dump and church list.
- [x] Write the seed script for Neon.
- [x] Run `npm run seed` on the Neon database and check counts.

### Phase 3 — API (done)
- [x] Add shared DB and HTTP helpers.
- [x] Implement conferences, areas, churches and statistics endpoints.
- [x] Add validation and error mapping (including a clear message when tables
      are missing).
- [x] Fix the distance sort bug (`ORDER BY distance_km`, not `c.distance_km`).
- [x] Add admin sign up, sign in, change password, logout and session guard.
- [x] Test endpoints against the seeded Neon database.

### Phase 4 — Frontend (done)
- [x] Build Home, Find Church, Dashboard and Admin pages.
- [x] Port styles and church details modal.
- [x] Add map search, geolocation and distance view.
- [x] Add admin CRUD flows.
- [x] Add sign-in gate, first sign-up and forced password change.
- [x] Add glass theme layer and show member counts.
- [x] Check Home, Find Church and the admin sign-up screen in the browser.

### Phase 5 — Deployment (mostly done)
- [x] Create a Neon project and copy `DATABASE_URL` into `.env`.
- [x] Run `npm run seed`.
- [x] Test locally with `npm run serve` (`npm run dev` also works).
- [ ] Push the code to Git.
- [ ] Import the repo in Vercel.
- [ ] Connect Neon to the Vercel project (sets `DATABASE_URL`).
- [ ] Deploy and check the live site.

### Phase 6 — Testing (done)
- [x] Unit tests: dataset, password hashing, password rules, HTTP helpers.
- [x] Live API tests: auth flow, guard, CRUD, validation, PostGIS search,
      statistics, delete rules, logout.
- [x] End-to-end HTTP checks: built pages, assets, API data, 401 guard.
- [ ] Add browser-driven end-to-end tests (currently done by hand in preview).

### Phase 7 — Follow-ups (optional)
- [x] Admin login for admin endpoints.
- [ ] Add geocoding for real church addresses (for example Nominatim) so
      coordinates are real, not computed from town centres.
- [ ] Add member registration, affiliation requests and retention reports
      from the original project plan.
- [ ] Save PostGIS polygon layers for conference or area boundaries.
- [ ] Add automated API tests.

## 9. Checks

- `npm run build` passes.
- `npm test` passes: 20 tests (unit, auth flow, CRUD, PostGIS search, stats).
- `npm run test:e2e` passes: 10 HTTP checks against the built app.
- Database check: 5 conferences, 9 provinces, 46 areas, 179 churches; every
  church has coordinates, area, member count and contact details.
- Browser check: Home shows 5 conferences and glass cards; Find Church shows
  179 cards with member counts; `/admin` shows the first-time sign-up screen;
  no console errors.
- Not yet checked: the deployed Vercel site and sign-in on a phone.
