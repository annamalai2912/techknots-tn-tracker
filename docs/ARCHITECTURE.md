# System Architecture
**Project:** TechKnots Tamil Nadu Expansion Tracker  
**Stack:** Next.js 15 (App Router, TypeScript) + Supabase (PostgreSQL, Auth, RLS) + Tailwind CSS + Leaflet  

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser Client                           │
│  Next.js App Router (React 19 + TypeScript + Tailwind CSS)      │
│  • Interactive Leaflet GIS Map (client-only dynamic import)     │
│  • Command Search (⌘K), Kanban Pipeline, Directory, Drawer      │
│  • Optimistic UI + Zod client-side form validation              │
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTPS / Cookie Session
┌───────────────────────────────▼─────────────────────────────────┐
│                    Next.js Server Layer                         │
│  • Server Components (initial data fetch, auth gate)            │
│  • Server Actions / Route Handlers (/api/*)                     │
│  • Zod schema validation + Role-based guards                    │
│  • @supabase/ssr server client                                  │
└───────────────────────────────┬─────────────────────────────────┘
                                │ TLS / PostgREST + Auth
┌───────────────────────────────▼─────────────────────────────────┐
│                      Supabase Platform                          │
│  • PostgreSQL 15+ (districts, institutions, follow_ups,         │
│    activity_logs, profiles, expansion_targets)                  │
│  • Row-Level Security (RLS) enforcing admin/coordinator/viewer  │
│  • Database Triggers (auto district rollup + updated_at)        │
│  • Supabase Auth (Email/Password + JWT claims)                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Directory Structure

```text
techknots-tn-tracker/
├── docs/                        # PRD, Architecture, Database, Security, etc.
├── supabase/
│   ├── migrations/              # Ordered SQL migrations (schema, RLS, triggers, seed)
│   └── seed.sql                 # 38 Tamil Nadu districts + realistic starter data
├── src/
│   ├── app/
│   │   ├── (auth)/login/        # Clean sign-in page
│   │   ├── (dashboard)/         # Authenticated app shell & main workspace
│   │   ├── api/health/          # Health check endpoint
│   │   ├── layout.tsx           # Root layout, fonts (Inter / JetBrains Mono)
│   │   └── globals.css          # Tailwind v4 + design tokens
│   ├── components/
│   │   ├── ui/                  # Reusable primitives (Button, Dialog, Drawer, Input, Select, Table)
│   │   ├── layout/              # TopBar, KpiStrip, TabNav, CommandSearch
│   │   ├── map/                 # TamilNaduMap (Leaflet), MapControls, DistrictDrawer
│   │   ├── pipeline/            # KanbanBoard, PipelineColumn, PipelineCard
│   │   ├── directory/           # InstitutionTable, DirectoryFilters
│   │   ├── performance/         # PerformanceTable, TargetSettingsModal
│   │   └── institutions/        # InstitutionFormModal (viewport-safe)
│   ├── lib/
│   │   ├── supabase/            # client.ts, server.ts, middleware.ts
│   │   ├── validators/          # Zod schemas for institutions, follow-ups, targets
│   │   ├── constants/           # 38 TN districts metadata, GeoJSON boundaries, pipeline stages
│   │   └── utils/               # Currency (INR), date formatting, CSV export
│   ├── actions/                 # Next.js Server Actions (institutions, districts, follow-ups, targets)
│   └── types/                   # TypeScript domain & DB types
└── tests/                       # Unit (Vitest) + E2E (Playwright)
```

---

## 3. Data Flow & State Management

1. **Initial Load (SSR):**
   - `src/app/(dashboard)/page.tsx` (Server Component) verifies the Supabase session via `createClient()`, redirects unauthenticated users to `/login`, and fetches `districts`, `institutions`, `follow_ups`, `activity_logs`, `expansion_targets`, and `profiles` in parallel.
2. **Mutations (Server Actions):**
   - All writes go through typed Next.js Server Actions (`src/actions/*.ts`) validated with Zod.
   - Server Actions execute against Supabase with the user's authenticated session (so PostgreSQL RLS is always enforced).
   - `revalidatePath("/")` refreshes server state; client components apply optimistic updates for snappy Kanban drags and status toggles.
3. **Database-Enforced Integrity:**
   - A PostgreSQL trigger automatically updates `districts.status` to `mou_signed` when an institution's `pipeline_stage` advances to `7` (`MoU Signed`) or higher, or `in_discussion` when an institution is in stages `3–6` and the district is not yet `mou_signed`.
   - `activity_logs` records are inserted server-side on institution creation, stage changes, and district status updates.

---

## 4. Key Architectural Decisions
- **Leaflet via Dynamic Import (`ssr: false`):** Leaflet requires `window`; loading `TamilNaduMap` with `next/dynamic(..., { ssr: false })` prevents SSR hydration errors while keeping initial bundle size low.
- **No Raw JSON / LocalStorage Fallback:** Production state lives strictly in Supabase. If environment variables are missing, the app fails loudly with a clear configuration error rather than silently falling back to `localStorage`.
- **Tabular Numerals & INR Formatting:** All counts and currency values use `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })` and `tabular-nums`.
