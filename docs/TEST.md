# Testing Strategy & Verification Plan
**Project:** TechKnots Tamil Nadu Expansion Tracker  

---

## 1. Test Pyramid

| Layer | Tooling | Scope |
| :--- | :--- | :--- |
| **Unit & Validator Tests** | Vitest | Zod schemas, INR formatter, CSV injection escaping, KPI aggregation helpers, district status rollup logic |
| **Component Tests** | Vitest + React Testing Library | KPI strip rendering, Directory filters, InstitutionFormModal validation, CommandSearch |
| **End-to-End (E2E)** | Playwright / Browser QA | Auth gate, Map click → District Drawer, Add Institution → Pipeline → Directory sync, responsive desktop (`1440×900`) & mobile (`375×812`) |
| **Static & Build Checks** | `tsc --noEmit`, `eslint`, `next build` | Zero type errors, zero lint warnings, clean production bundle |

---

## 2. Critical Test Cases

### Unit Tests (`tests/unit/`)
1. **Zod Institution Validator:**
   - Rejects missing required fields (`name`, `district_id`, `contact_person`).
   - Rejects negative `est_value_inr` or `programmes_conducted`.
   - Rejects invalid email/mobile formats when provided.
2. **CSV Export Utility:**
   - Escapes commas, quotes, and newlines properly.
   - Neutralizes formula-injection prefixes (`=`, `+`, `-`, `@`).
3. **KPI & District Rollup Calculations:**
   - Correctly computes `TN Coverage %`, `Signed MoUs`, `CoEs`, and total pipeline value (`₹`).
   - Verifies that all 38 districts are present in constants and match expected slugs.

### Integration / E2E Flows
1. **Auth Redirect:** Unauthenticated `/` redirects to `/login`.
2. **Map & District Drawer:** Clicking a district on the map or Quick Jump opens the 560px District Profile Drawer with its institutions, follow-ups, and activity log.
3. **Global Search (`⌘K`):** Searching `"Chennai"` or an institution name from any tab jumps straight to that district/institution.
4. **Viewport-Safe Modal:** At `1440×900` and `768×1024`, the Add Institution modal's `Save` and `Cancel` buttons remain visible without page-level overflow.
5. **Pipeline Advancement:** Moving an institution to Stage 7 (`MoU Signed`) updates the KPI strip and district status.
