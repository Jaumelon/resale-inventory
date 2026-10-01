# Resale Inventory

A personal inventory app for tracking clothing bought to resell.

Single user, installable PWA, works on PC, iPhone and iPad. Target running cost: **$0**.

## Status

**Phase 0A complete.** The application shell runs locally. There is no database
schema and no real data yet — the grid shows placeholder cards.

| Phase | What | Status |
| --- | --- | --- |
| 0A | Vite + React + TypeScript skeleton, routing, design system | done |
| 0B | Cloudflare Pages deploy + Supabase keep-alive | next |
| 1 | Add item, image upload, grid, detail page | |
| 2 | Tags, keyword search, filters | |
| 3 | Sold flow + Sold section | |
| 4 | Stats dashboard | |
| 5 | Configurable card fields, polish, install to home screen | |

## Stack

- **React 19 + TypeScript + Vite** — one codebase for every device
- **TanStack Query** — server state and caching
- **TanStack Router** — routing
- **TanStack Virtual** — smooth grid scrolling at 2,000 items
- **Supabase** — Postgres, auth and image storage (free tier)
- **Cloudflare Pages** — hosting (free tier, unlimited bandwidth)
- **vite-plugin-pwa** — makes the app installable

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

### Environment variables

Copy `.env.example` to `.env.local` and fill in the two values from your
Supabase project (**Project Settings → Data API**):

- `VITE_SUPABASE_URL` — the API URL
- `VITE_SUPABASE_ANON_KEY` — the publishable key

`.env.local` is git-ignored. Never commit it, and never put the
`service_role` / secret key anywhere in frontend code.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the built output locally |
| `npm run lint` | Run Oxlint |

## Project layout

```
src/
  components/           shared UI (AppLayout = header, nav, content frame)
  features/
    inventory/          grid, detail page, placeholder data
    sales/              the Sold section
  lib/                  Supabase client, env validation, query client
  router.tsx            route definitions
  index.css             design tokens and all styling
```
