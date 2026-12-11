# Product Requirements Document (PRD)
**Project:** TechKnots Tamil Nadu Expansion Tracker  
**Organization:** TechKnots Academy LLP  
**Version:** 2.0 (Ground-Up Reconstruction)  
**Status:** Approved for Build  

---

## 1. Executive Summary
TechKnots Academy LLP partners with engineering colleges, polytechnics, arts & science institutions, and schools across all **38 districts of Tamil Nadu** to establish Memoranda of Understanding (MoUs), Centres of Excellence (CoEs), and hands-on technical training programmes (IoT, Robotics, AI, Full-Stack).

Version 1.0 was a client-only `localStorage` prototype with UX friction (hidden map labels at default zoom, non-global search, overflowing modals, hardcoded targets, developer-facing JSON/LocalStorage modals, and no multi-user persistence).  

Version 2.0 reconstructs the application from scratch as a **production-grade, multi-user GIS + Institutional CRM** powered by **Next.js (App Router)** and **Supabase (PostgreSQL + Auth + Row-Level Security)**—with zero decorative clutter, zero developer badges, zero raw JSON UI, and zero Lottie bloat.

---

## 2. Goals & Non-Goals

### Goals
1. **Single Source of Truth:** Persist all 38 districts, institutions, contacts, pipeline stages, MoUs, CoEs, follow-ups, and activity logs in PostgreSQL via Supabase.
2. **GIS-First Visibility:** Render all 38 Tamil Nadu districts on an interactive map with readable labels at default zoom, status color-coding, hover tooltips, and instant drill-down into a District Profile drawer.
3. **Zero-Friction CRM Workflows:**
   - Global search (`⌘K` / header search) across districts, institutions, and contacts from any tab.
   - Ergonomic, viewport-safe forms (sticky header/footer) for adding/editing institutions.
   - 9-stage Partnership Pipeline with drag-and-drop and one-click stage advancement.
   - Automatic district status rollup when an institution reaches `MoU Signed` (Stage 7+).
4. **Actionable Follow-ups & Accountability:** Assign owners (`assigned_to`), track overdue/upcoming follow-ups, and log every status change in an immutable activity timeline.
5. **Configurable Expansion Targets:** Store annual/FY targets (Districts, MoUs, CoEs, Revenue) in the database rather than hardcoding them.

### Non-Goals
- No public unauthenticated write access.
- No developer-facing "Local Storage / Schema Guide" modals, JSON dump viewers, or decorative status badges in the UI.
- No Lottie animations or gratuitous motion effects.
- No multi-state/national expansion outside Tamil Nadu's 38 districts in this release.

---

## 3. User Roles & Personas
| Role | Capabilities |
| :--- | :--- |
| **Admin** | Full CRUD on districts, institutions, follow-ups, activity logs, team members, and annual expansion targets. Can delete records and export data. |
| **Coordinator** | Create/edit institutions, log follow-ups, advance pipeline stages, update district status, and view reports. Cannot delete districts or modify org-wide targets. |
| **Viewer** | Read-only access to map, pipeline, directory, and performance reports (e.g., leadership/stakeholders). |

---

## 4. Functional Requirements

### FR-1: Authentication & Workspace Shell
- Email/password sign-in and session management via Supabase Auth (`@supabase/ssr`).
- Clean sign-in screen; authenticated users land directly on the operational workspace.
- Top bar contains only: Brand mark + title, Global Search (`⌘K`), primary `+ Add Institution` CTA, and User Menu (profile/role/sign-out).

### FR-2: Live KPI Strip & Targets
- Compact, scannable KPI strip showing:
  - District Coverage (`MoU Signed` / `38`, plus `%`)
  - Breakdown counts: `In Discussion`, `Contacted`, `Not Signed`, `Unverified`
  - `Registered Institutions`
  - `Signed MoUs` vs configurable target (e.g. `50`)
  - `Centres of Excellence` vs configurable target (e.g. `2`)
  - `Pipeline Value (₹ INR)`

### FR-3: View 1 — Map & Overview
- **Interactive 38-District Tamil Nadu Map** (Leaflet + GeoJSON/polygons):
  - Status filter (`All`, `MoU Signed`, `Discussion in Progress`, `Contacted`, `MoU Not Signed`, `Not Verified`).
  - Smart labels: clean centroid labels visible at default zoom without overlapping; full details on hover tooltip.
  - `Reset View` and zoom controls.
- **District Profile Slide-Over Drawer:**
  - Opens on district click (from Map, Quick Jump, Global Search, or Performance table).
  - Shows district KPIs, editable District Status, linked institutions list, district follow-up queue, and chronological activity log.
- **Overview Side Panel:**
  - **Annual Expansion Targets** with live progress bars (fetched from `expansion_targets` table).
  - **Upcoming & Overdue Follow-ups** sorted by urgency, with one-click "Mark Done" or "Open Institution".
  - **All 38 Districts Quick Jump** with instant local filter.

### FR-4: View 2 — Partnership Pipeline (Kanban)
- 9-stage horizontal board:
  1. `Not Contacted`
  2. `Contacted`
  3. `Meeting Scheduled`
  4. `Discussion in Progress`
  5. `Proposal Submitted`
  6. `Management Approval Pending`
  7. `MoU Signed`
  8. `Programme Initiated`
  9. `Active Institutional Partner`
- Drag-and-drop cards between columns + accessible stage dropdown on each card.
- Advancing to Stage 7+ automatically updates the parent district's status to `mou_signed` (and logs the event).

### FR-5: View 3 — District & Institution Directory
- Searchable, sortable, multi-filter table (District, Institution Type, Pipeline Stage, MoU Status, CoE Status, Assigned Owner).
- Inline quick actions: View/Edit, Log Follow-up, Advance Stage, Delete (Admin only).
- Validated CSV Export of filtered records.

### FR-6: View 4 — Performance & Targets
- 38-row District Performance Report: District, Status, Institutions, Signed MoUs, Ongoing Discussions, CoEs, Estimated Value (`₹ INR`), and `Open District` action.
- Target Management panel (Admin only) to update FY targets.
- CSV Report Download.

---

## 5. UX & Quality Standards (Fixes from v1.0)
- **Viewport-Safe Modals:** Add/Edit Institution modal uses a constrained height (`max-h-[85vh]`) with sticky header and sticky footer so `Save` and `Cancel` are always visible without page scroll.
- **True Global Search:** Typing in the header search or pressing `⌘K` queries districts and institutions across the entire app and navigates directly to the selected district drawer or institution modal.
- **Zero AI Slop:** No glowing gradients, no decorative "38 Districts GIS" / "FY Expansion" / "Local Storage" badges, no JSON schema modals, no Lottie icons. Crisp tabular numerals (`tabular-nums`) for all counts and currency.
