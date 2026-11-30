# Logistics Dashboard

Next.js 16 App Router dashboard for importing employee data from XLSX and searching by NIK KTP or NIK Karyawan.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). `/` redirects to `/dashboard`.

Copy `.env.example` to `.env` and set `DATABASE_URL` before using search or import.

## Commands

```bash
pnpm dev          # dev server (Turbopack)
pnpm build        # production build
pnpm start        # production server
pnpm lint         # ESLint
pnpm exec tsc --noEmit
pnpm db:generate  # Drizzle migrations from db/schema.ts
pnpm db:migrate
pnpm db:push
pnpm db:studio
```

## Project structure

Feature-first layout: each route owns its components and hooks; shared code lives at the root.

```
app/
  layout.tsx                  root layout (fonts, globals.css)
  globals.css                 Tailwind v4 + shadcn theme tokens
  (dashboard)/
    layout.tsx                dashboard shell (brand + navigation)
    dashboard/                search feature, URL /dashboard
      page.tsx
      components/
      hooks/
    import/                   XLSX import feature, URL /import
      page.tsx
      components/
      hooks/
  api/                        route handlers
  api-docs/                   Swagger UI shell
components/
  ui/                         shadcn primitives (generated)
  page-header.tsx             shared page heading
  site-nav.tsx
hooks/                        shared hooks
lib/                          framework integration (cn, OpenAPI document)
services/                     browser API clients + server import pipeline
utils/                        pure formatting helpers
types/                        shared API types
db/                           Drizzle client and schema
drizzle/                      generated migrations
```

## Styling

Tailwind CSS v4 (`@tailwindcss/postcss`, no `tailwind.config.js`) with shadcn/ui using the Radix Nova preset. Theme tokens are defined in `app/globals.css`; dark mode follows the operating system `prefers-color-scheme`.

Add shadcn components with the CLI:

```bash
pnpm dlx shadcn@latest add <component>
```

Generated files under `components/ui/` are managed by the CLI; do not hand-edit them.

`.npmrc` sets `node-linker=hoisted`: Turbopack 16.4 fails to resolve pnpm's isolated, symlinked Radix packages, and hoisted linking keeps `next build` working.

## API

- `GET /api/employees?nikKtp=…` or `?nikKaryawan=…`
- `POST /api/employees/import` with an `.xlsx` file in the `file` field
- `GET /api/openapi` — OpenAPI document
- `GET /api-docs` — Swagger UI
