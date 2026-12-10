# Logistics Dashboard

Next.js 16 App Router dashboard for syncing employee data from a master API and searching by NIK KTP or NIK Karyawan.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). `/` redirects to `/dashboard`.

Copy `.env.example` to `.env` and set `DATABASE_URL` before using search or sync.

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
    sync/                     employee sync feature, URL /sync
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
services/                     browser API clients + server sync pipeline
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
- `POST /api/employees/sync` — pull the employee/site snapshot from `EMPLOYEE_SYNC_URL` and upsert local rows
- `POST /api/cod-records/sync` — pull COD cases from the Apps Script sheet and update `cod_records`; optional `?year=2025`, `?dryRun=1`
- `GET /api/cron/cod-sync` — protected daily trigger; requires `Authorization: Bearer $CRON_SECRET`
- `GET /api/openapi` — OpenAPI document
- `GET /api-docs` — Swagger UI

## Employee sync

The **Sinkronisasi** page pulls `GET $EMPLOYEE_SYNC_URL` (with `$EMPLOYEE_SYNC_KEY` appended as the query parameter named by `EMPLOYEE_SYNC_KEY_PARAM`, default `apiKey`) and upserts companies by `kodeDp` and employees by `NIK KTP` in one transaction. Fields owned by the API are overwritten, including with null; rows absent from the payload are left alone and nothing is deleted. Bank branch columns and other fields the API does not carry are preserved.

The XLSX import was removed. Personal-data columns the API does not expose (`email`, birth data, religion, education, domicile, family card, contact name/address) stay null unless the upstream API starts returning them.

Required env: `EMPLOYEE_SYNC_URL`, plus `EMPLOYEE_SYNC_KEY` when the endpoint expects it. Fixed parameters such as `?action=data` go in the URL; the key parameter name is `EMPLOYEE_SYNC_KEY_PARAM`.

## COD auto-sync

The COD records list has a **Sinkronkan sekarang** button. It calls the Apps Script GET endpoint, matches each row to an employee by NIK Karyawan (falling back to NIK KTP), and updates `nominal_cod`, `paid_amount`, `remaining_amount`, and `status` on the employee's latest COD record in the sheet year. When the employee has no record in that year, the sync creates one with `record_date` taken from the row's `tanggal` (falling back to the first day of the sheet month, then 1 January when only the year is known); `file_name` stays empty. On existing records, `record_date` is overwritten from `tanggal` when the row provides one inside the sheet year; a `tanggal` from another year is ignored.

Daily schedule: **00:00 Asia/Jakarta**.

- Single-instance self-hosted server: set `ENABLE_COD_SYNC_CRON=true`. `instrumentation.ts` starts `node-cron` with `timezone: "Asia/Jakarta"`.
- Vercel/serverless or multiple instances: keep `ENABLE_COD_SYNC_CRON=false`, set `CRON_SECRET`, and configure a platform cron for `GET /api/cron/cod-sync` with that bearer token. Vercel Cron uses UTC: `0 17 * * *`.
- System cron example:

  ```cron
  CRON_TZ=Asia/Jakarta
  0 0 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/cron/cod-sync
  ```
