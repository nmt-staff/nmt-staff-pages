# NMT Staff Pages

Personal developer page that pulls profile data, photos and projects from the main NMT Staff website through a thin Express proxy. No database, no admin API, no write operations.

## How it works

```
Browser -> personal page (React, single "/" page)
              | /api/developer, /api/projects, /api/config
              | /api/staff/:endpoint/photo/:num
              | /api/projects/:endpoint/picture
              v
       Express proxy (reads .env)
              | NMT_STAFF_URL + DEVELOPER_ENDPOINT
              v
       NMT Staff (public GET endpoints only)
```

- `GET /api/developer` — developer profile from `GET {NMT_STAFF_URL}/api/developers/{DEVELOPER_ENDPOINT}`.
- `GET /api/projects` — projects that belong to this developer (filtered from `GET {NMT_STAFF_URL}/api/projects`).
- `GET /api/staff/:endpoint/photo/:num` — proxy for the developer's photos (1–3), only for the configured endpoint.
- `GET /api/projects/:endpoint/picture` — proxy for pictures of the developer's projects only.
- `GET /api/config` — public `siteUrl` used for links back to NMT Staff.
- `GET /api/health` — health check with app version.

Upstream JSON responses are cached in memory for 60 seconds. If NMT Staff is unavailable, the page shows an error screen with a retry button.

## Configuration

Create `.env` in the project root (see `.env.example`):

```env
NMT_STAFF_URL=https://nmt-staff.example.com
DEVELOPER_ENDPOINT=dyoo
PORT=5784
```

- `NMT_STAFF_URL` — base URL of the main NMT Staff site, no trailing slash. Server-side only.
- `DEVELOPER_ENDPOINT` — endpoint of the developer whose personal page is shown.
- `PORT` — port for the Express server (default `5784`).

## Development

```bash
npm install
npm run dev
```

The Express server with Vite middleware serves both the API and the React SPA on one port.

## Build and run

```bash
npm run build
npm start
```

`npm run build` builds the client into `dist/public` and bundles the server into `dist/index.js`.

## Checks

```bash
npm run check
```

## Docker

```bash
docker build -t nmt-staff-pages .
docker run --env-file .env -p 5784:5784 nmt-staff-pages
```

The image is published as `ghcr.io/nmt-staff/nmt-staff-pages` by `.github/workflows/deploy.yml`. Multiple developers can be hosted on the same server: each instance gets its own `.env`, and the `-<endpoint>` suffix for the app/container name is configured manually on the server for the first deploy.

## Project structure

```text
client/src/
  App.tsx                  # App shell, single page
  pages/PersonalPage.tsx   # Profile, contacts, projects
  components/              # Header, PolaroidFan, ProjectCard, Markdown, lightbox, UI primitives
  lib/                     # i18n, query client, country flags, utils
server/
  index.ts                 # Express bootstrap
  routes.ts                # Personal API + image proxy + SPA
  upstream.ts              # NMT Staff fetch client and cache
  meta.ts                  # Open Graph / Twitter meta tags
  vite.ts                  # Dev middleware and production static serving
public/locales/            # RU/EN translations
shared/schema.ts           # StaffMember and Project types
```
