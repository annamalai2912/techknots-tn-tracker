# Code Style & Engineering Standards
**Project:** TechKnots Tamil Nadu Expansion Tracker  

---

## 1. TypeScript & Next.js Conventions
- **Strict TypeScript:** `"strict": true`, `"noUncheckedIndexedAccess": true`. Never use `any`; use `unknown` + Zod narrowing or explicit interfaces.
- **Server vs. Client Components:**
  - Default to React Server Components (`page.tsx`, data loaders).
  - Add `"use client"` only at interactive leaves (map, Kanban board, filters, modals, forms).
- **Imports:** Use `@/*` path alias mapped to `src/*`. Group imports: (1) React/Next, (2) Third-party, (3) Internal `@/lib`, `@/actions`, (4) Components, (5) Types.

---

## 2. Naming Conventions
- **Files:** `kebab-case.ts` for utilities/actions/validators; `PascalCase.tsx` for React components.
- **Database Columns:** `snake_case` (mapped cleanly in `src/types/database.ts`).
- **Component Props:** `interface <ComponentName>Props`.
- **Server Actions:** Verb-first (`createInstitution`, `updatePipelineStage`, `completeFollowUp`, `updateDistrictStatus`).

---

## 3. Component & Logic Rules
- **Single Responsibility:** Keep components under ~200 lines; extract subcomponents or custom hooks when a component grows.
- **No Duplicated Logic:** Centralize pipeline stage definitions, status color mappings, INR formatting, and CSV escaping in `src/lib/constants/` and `src/lib/utils/`.
- **Error Handling:**
  - Server Actions return a typed result `{ ok: true; data: T } | { ok: false; error: string }`.
  - Never swallow errors silently; surface clear, actionable toast/inline messages to the user.
- **Accessibility:**
  - Every icon-only button has an `aria-label`.
  - Modals and drawers trap focus and close on `Escape`.
  - Interactive table rows and Kanban cards support keyboard navigation.

---

## 4. Formatting & Linting
- ESLint (`eslint-config-next` + TypeScript rules) must pass with **0 errors and 0 warnings**.
- `tsc --noEmit` must pass before any commit or build.
