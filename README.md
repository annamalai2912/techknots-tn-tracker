# TechKnots — Tamil Nadu Expansion Tracker

An interactive **38-District GIS & Institutional Partnership CRM** built for **TechKnots Academy LLP** (*"One knot at a time."*) to manage outreach, Memoranda of Understanding (MoUs), Centres of Excellence (CoEs), training programmes, and revenue collection across Tamil Nadu.

---

## Key Features

- **38-District Interactive GIS Map:** Leaflet + local Tamil Nadu GeoJSON boundary polygons with status color-coding, hover tooltips, status legend, and click-to-open District Profile drawers.
- **Real-Time Multi-User Sync:** Powered by Supabase PostgreSQL, Auth, Row-Level Security (RLS), and live `postgres_changes` subscriptions.
- **District Profile Drawer:** Manage district status, view registered colleges, log 1-click Calls/Visits/Demos, schedule & complete follow-ups, and upload/open MoU PDFs in Supabase Storage.
- **9-Stage Partnership Pipeline:** Drag-and-drop Kanban board (`1. Not Contacted` → `9. Active Institutional Partner`) with automatic district MoU coverage rollup at Stage 7+.
- **Programmes & Payment Ledger:** Track workshops, bootcamps, FDPs, and CoE labs, student reach, trainer workload, and invoiced vs. collected revenue (`₹ INR`).
- **Executive Analytics & Reporting:** Regional coverage (`North`, `West`, `Central`, `South`, `Delta`), pipeline conversion rates, MoU Renewal Radar (30/90-day expiry alerts), validated bulk CSV import/export, and Print/PDF reports.
- **First-Time User Onboarding Wizard:** Built-in 5-step interactive walkthrough (`?` in the top header) plus a complete [User Manual PDF](docs/TechKnots_Expansion_Tracker_User_Manual.pdf).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling & Motion:** Tailwind CSS v4, Frosted Glassmorphism, `@animate-ui/react`, `motion`, `lucide-react`
- **Mapping:** Leaflet + OpenStreetMap + Tamil Nadu 38-District GeoJSON
- **Backend & Database:** Supabase (PostgreSQL, Auth, RLS, Storage, Realtime)
- **Validation & Testing:** Zod, Vitest

---

## Local Setup & Database Migrations

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
   ```

3. **Run Supabase SQL migrations (in order) via Supabase SQL Editor:**
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/seed.sql`
   3. `supabase/migrations/0002_operations_upgrade.sql`
   4. `supabase/migrations/0003_documents_and_communications.sql`
   5. `supabase/migrations/0004_tn_colleges_seed.sql`

4. **Create users & assign Admin role:**
   Add users in **Supabase → Authentication → Users**, then promote your admin account:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@techknots.in';
   ```

5. **Run locally:**
   ```bash
   npm run dev
   ```

---

## Scripts

```bash
npm run dev        # Start Next.js development server
npm run typecheck  # Run TypeScript compiler check
npm run test       # Run Vitest unit tests
npm run lint       # Run ESLint
npm run build      # Build for production
```

---

## Documentation

- [User Manual (Markdown)](docs/USER_MANUAL.md) | [User Manual (PDF)](docs/TechKnots_Expansion_Tracker_User_Manual.pdf)
- [Product Requirements (PRD)](docs/PRD.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [Security Controls](docs/SECURITY.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [Code Style](docs/CODE_STYLE.md)
- [Testing Strategy](docs/TEST.md)
