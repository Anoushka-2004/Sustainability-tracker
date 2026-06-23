# Team Sustainability Tracker

A web app where team members log one daily RAG status (GREEN=sustainable, GREY=strained, RED=unsustainable) to track workload/wellbeing/pace over time. "Sustainability" here means human pace and wellbeing, NOT environmental impact. Headline metric: % sustainable (green/total). Watch metric: red day count.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- API contract (source of truth): `lib/api-spec/openapi.yaml` → codegen produces `@workspace/api-zod` (server Zod schemas) and `@workspace/api-client-react` (React Query hooks + TS types).
- DB schema (source of truth): `lib/db/src/schema/app.ts` (clusters, teams, profiles, entries) and `lib/db/src/schema/auth.ts` (Replit Auth tables).
- Frontend: `artifacts/sustainability-tracker/` — Log my day (`/`) and My dashboard (`/dashboard`); auth + onboarding gating in `src/App.tsx`.
- Backend routes: `artifacts/api-server/src/routes/` (profile, org, entries, dashboard, auth, health).

## Architecture decisions

- One entry per user per day enforced by a unique `(userId, date)` constraint; writes are upserts (`onConflictDoUpdate`).
- Onboarding creates cluster/team by name if absent (case-sensitive match within cluster) so the org tree fills in organically.
- Dashboard summary is computed in-app from status counts (percentSustainable = round(green/total*100), null when no entries).
- Period filters (`this_month` | `last_30_days` | `all_time`) resolve to an inclusive UTC start date; `all_time` means no lower bound.
- Status is conveyed by color + label + icon for accessibility; never color alone.

## Product

Team members log a single daily RAG status with optional feeling, limitation tags, and a note. The dashboard shows % sustainable, red day count, status breakdown, and recent entries, filterable by period.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Generated query-param Zod schemas use `zod.coerce.date()` / `zod.date()`. `zod.date()` (used for the by-date query) rejects string query params, so validate that date manually (regex) in the route instead of using the generated schema.
- DB `date` columns are `PgDateString` (string `YYYY-MM-DD`). Convert any `Date` from coerced Zod input to a string before insert/compare.
- Restart the API Server workflow after adding/changing routes — new routes 404 until restart.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
