# AI Agent & Engineering Operating Guide
**Project:** TechKnots Tamil Nadu Expansion Tracker  

---

## 1. Purpose
This document defines the rules and context for any AI coding agent working in `e:\techknots-tn-tracker`.

---

## 2. Mandatory Guardrails
1. **Zero AI Slop:**
   - Never add decorative developer badges (`Local Storage`, `38 Districts GIS`, `FY Expansion`, `Beta`, `AI Powered`).
   - Never expose raw JSON, SQL schemas, or developer architecture guides inside the user-facing app.
   - Never install or use `lottie-react` or Lottie JSON animations. Use `lucide-react` icons only.
2. **Backend-First Truth:**
   - All mutations and reads go through Supabase (`src/lib/supabase/server.ts` / `client.ts`) and typed Server Actions (`src/actions/*`).
   - Never silently fall back to `localStorage` for domain data.
3. **Strict TypeScript & Validation:**
   - Every Server Action must validate inputs with Zod (`src/lib/validators/*`) and check `supabase.auth.getUser()`.
   - Run `npm run typecheck` and `npm run lint` after edits.
4. **Design System Fidelity:**
   - Follow `docs/DESIGN_SYSTEM.md` tokens (`#14532D` brand green, `#F8FAFC` canvas, `tabular-nums` for numbers).
   - Keep modals `max-h-[85vh]` with sticky headers/footers.

---

## 3. Common Commands
```bash
npm run dev          # Start Next.js dev server
npm run typecheck    # Run tsc --noEmit
npm run lint         # Run ESLint
npm run test         # Run Vitest unit tests
npm run build        # Production build check
```
