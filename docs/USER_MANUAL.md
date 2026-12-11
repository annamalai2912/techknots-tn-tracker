# TechKnots Tamil Nadu Expansion Tracker — User Manual & Feature Guide
**Organization:** TechKnots Academy LLP (*"One knot at a time."*)  
**Platform:** Next.js + Supabase (PostgreSQL, Auth, Realtime, Storage)  

---

## 1. Overview
The **TechKnots Tamil Nadu Expansion Tracker** is an operational CRM and 38-district GIS workspace built for managing institutional partnerships, MoUs, Centres of Excellence (CoEs), training programmes, and revenue collection across Tamil Nadu.

Every change made by any team member syncs in real time across all active browsers.

---

## 2. User Roles & Permissions
| Role | What They Can Do |
| :--- | :--- |
| **Admin** | Full access: create/edit/delete institutions & documents, manage FY expansion targets, promote/demote team member roles, and export/print reports. |
| **Coordinator** | Create/edit institutions, advance pipeline stages, log calls/visits, upload MoU documents, schedule/complete follow-ups, and manage programmes & payments. |
| **Viewer** | Read-only access to all dashboards, maps, directories, and reports (ideal for leadership/stakeholders). |

---

## 3. Navigation & Core Modules

### A. Global Header (`⌘ K` Search & Quick Actions)
- **Global Search (`⌘ K` / `Ctrl + K`):** Search any of the 38 Tamil Nadu districts or any registered college from anywhere in the app and jump directly to it.
- **Quick Add (`+`):** Opens the Register Institutional Partnership modal.
- **Follow-up Bell:** Shows the count of pending follow-ups and jumps to your Dashboard queue.
- **Help (`?`):** Reopens the interactive **First-Time User Walkthrough Wizard** at any time.

### B. Dashboard
- **10 KPI Cards:** Live counts for `TN Coverage %`, all 5 district statuses (`MoU Signed`, `Discussion`, `Contacted`, `Not Signed`, `Not Verified`), `Institutions`, `Signed MoUs`, `CoEs`, and `Pipeline Value (₹)`.
- **Annual Expansion Targets:** Live progress bars against your `FY 2026-27` goals.
- **Upcoming Follow-ups:** Actionable queue highlighting overdue follow-ups with 1-click completion (`✓`).
- **Regional Coverage & Revenue:** Breakdown across `North`, `West`, `Central`, `South`, and `Delta` regions.
- **Pipeline Stage Funnel:** Stage-by-stage counts, `Outreach → Discussion %`, `Discussion → MoU %`, and `Average Deal Size`.
- **MoU Renewal Radar:** Alerts for MoUs expired or expiring within 30–90 days.

### C. Districts & Map (Split-Screen Workspace)
- **Left Pane (Colleges & Districts List):**
  - Filter by **District** (`All 38 Districts` or a specific district), **Status**, **Search**, or 1-click **Smart Filter Chips** (`All`, `Signed MoUs`, `CoE Active`, `Overdue`, `₹3L+`).
  - Switch between `Split Map` and `List` view, or sort by `Newest`, `Highest Value`, or `Name (A–Z)`.
  - **Import CSV / Export:** Batch-import up to 200 institutions from a `.csv` file with row-level validation, or export filtered records safely.
- **Right Pane (38-District GeoJSON Polygon Map):**
  - Hover over any Tamil Nadu district to view its live status and institution count.
  - Click any district polygon to open its **District Profile Drawer**.

### D. District Profile Drawer (Slide-Over)
Opening any district lets you:
1. View or manually override the **District Status**.
2. Inspect and edit all **Institutions / Colleges** in that district.
3. **Log Calls & Visits (`+ Log Call / Visit`):** Record `Call`, `Campus Visit`, `Email`, `WhatsApp`, or `Online Demo` with outcome (`Interested`, `Callback`, `Proposal Requested`, etc.).
4. **Schedule & Complete Follow-ups (`+ Schedule`).**
5. **Upload & Open MoU Documents (`+ Upload File`):** Store signed MoUs, proposals, invoices, or CoE charters in Supabase Storage.
6. Review the chronological **Recent Activity** audit trail.

### E. Pipeline (9-Stage Kanban)
- Drag-and-drop college cards across stages `1. Not Contacted` → `9. Active Institutional Partner` (or use each card's stage dropdown).
- **Automatic District Rollup:** Moving any institution to **Stage 7 (`MoU Signed`)** or higher automatically marks its parent district as `MoU Signed` in the map and KPIs.

### F. Programmes (Delivery & Payment Ledger)
- Schedule `Workshop`, `Bootcamp`, `FDP`, `CoE Lab`, `Hackathon`, or `Internship` batches.
- Track **Students Trained**, **Invoiced Revenue**, **Collected Revenue**, and **Outstanding Balance (`₹`)**—click any collected amount to record a payment inline.
- View **Trainer Workload & Revenue** cards aggregated automatically.

### G. MoUs & Directory, Activities, Performance, Team & Roles
- **MoUs & Directory:** Full filterable table with formula-safe CSV export.
- **Activities:** Real-time chronological feed of every action across the organization.
- **Performance:** 38-row District Performance table with **Print / PDF** executive report and Admin **Configure Targets**.
- **Team & Roles:** Coordinator leaderboard + Admin role management (`admin`, `coordinator`, `viewer`).
