# Security Architecture & Controls
**Project:** TechKnots Tamil Nadu Expansion Tracker  

---

## 1. Authentication & Session Management
- **Provider:** Supabase Auth (Email + Password).
- **Session Transport:** HTTP-only, `SameSite=Lax`, Secure cookies managed via `@supabase/ssr` in Next.js middleware (`src/middleware.ts`).
- **Route Protection:**
  - All dashboard routes (`/(dashboard)/*`) require a valid authenticated session; unauthenticated requests redirect to `/login`.
  - All Server Actions verify `supabase.auth.getUser()` (never trusting `getSession()` alone on the server).

---

## 2. Authorization & Row-Level Security (RLS)
Every table in `public` has **RLS enabled** (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).

| Table | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
| :--- | :--- | :--- | :--- | :--- |
| `profiles` | Authenticated users | System trigger only | Own profile (`auth.uid() = id`) or `admin` | `admin` only |
| `districts` | Authenticated users | Migration/seed only | `admin`, `coordinator` | Denied |
| `institutions` | Authenticated users | `admin`, `coordinator` | `admin`, `coordinator` | `admin` only |
| `follow_ups` | Authenticated users | `admin`, `coordinator` | `admin`, `coordinator` | `admin`, `coordinator` |
| `activity_logs` | Authenticated users | `admin`, `coordinator` | Denied (immutable) | Denied (immutable) |
| `expansion_targets` | Authenticated users | `admin` only | `admin` only | `admin` only |

Helper SQL function `public.current_user_role()` (`SECURITY DEFINER`, `STABLE`) reads `role` from `public.profiles WHERE id = auth.uid()`.

---

## 3. Input Validation & Injection Prevention
- **Zod Schemas:** Every Server Action validates incoming payloads using strict Zod schemas (`src/lib/validators/*`) before touching the database.
- **CSV Export Sanitization:** Cell values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with a single quote (`'`) to prevent CSV formula injection in Excel/Sheets.
- **No Raw SQL String Concatenation:** All queries use Supabase's parameterized PostgREST client.

---

## 4. Secrets & Environment Hygiene
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are the only client-exposed env vars.
- `SUPABASE_SERVICE_ROLE_KEY` is **never** imported in client components or exposed to the browser; it is reserved strictly for server-side admin/seed scripts if needed.
- `.env.local` is gitignored; `.env.example` documents required keys with placeholder values only.

---

## 5. HTTP Security Headers (`next.config.ts`)
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
