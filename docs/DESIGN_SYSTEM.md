# Design System
**Product:** TechKnots Tamil Nadu Expansion Tracker  
**Mode:** Operate (High-density, scannable operational CRM & GIS workspace)  

---

## 1. Visual Philosophy & Anti-Slop Rules
1. **Precision Over Decoration:** Every pixel must serve operational clarity. No marketing fluff, no glowing gradients, no glassmorphism, no floating decorative cards.
2. **Zero Developer Artifacts in UI:** Never display "Local Storage", "38 Districts GIS", "FY Expansion", "Powered by Next.js/Supabase", or raw JSON/schema dumps in the user interface.
3. **Zero Lottie / Gratuitous Motion:** Use crisp 16px–20px `lucide-react` stroke icons (`strokeWidth={1.75}`). Transitions are strictly functional (`150ms cubic-bezier(0.2, 0, 0, 1)` for hovers/drawers/modals).
4. **Viewport-Safe Dialogs:** Modals never exceed `85vh`. Headers and action footers are sticky; only the form body scrolls.

---

## 2. Color Tokens

### Surfaces & Neutrals
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | App background (`slate-50`) |
| `--bg-surface` | `#FFFFFF` | Cards, table rows, drawers, modals |
| `--bg-subtle` | `#F1F5F9` | Table headers, secondary buttons, input tracks |
| `--border-default` | `#E2E8F0` | 1px crisp dividers (`slate-200`) |
| `--border-strong` | `#CBD5E1` | Input borders, active dividers (`slate-300`) |
| `--text-primary` | `#0F172A` | Headings, primary values (`slate-900`) |
| `--text-secondary` | `#475569` | Labels, metadata (`slate-600`) |
| `--text-muted` | `#94A3B8` | Placeholders, disabled states (`slate-400`) |

### Brand & Semantic Statuses
| Meaning | Hex | Background Tint | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Brand** | `#2563EB` | `#EFF6FF` | Primary CTA (`+ Add Institution`), active sidebar nav, map pins |
| **MoU Signed** | `#15803D` | `#DCFCE7` | MoU Signed districts & badges |
| **In Discussion** | `#D97706` | `#FEF3C7` | Discussion in progress, pending approval |
| **Contacted** | `#2563EB` | `#DBEAFE` | Initial outreach / meeting scheduled |
| **Not Signed / Overdue** | `#DC2626` | `#FEE2E2` | MoU declined, expired, or overdue follow-up |
| **Not Verified** | `#64748B` | `#F1F5F9` | Unverified district status |
| **CoE Accent** | `#6D28D9` | `#EDE9FE` | Centre of Excellence indicator |

---

## 3. Typography
- **UI Sans:** `Inter` (`next/font/google`) — clean, high legibility at small sizes.
- **Monospace / Codes:** `JetBrains Mono` — used only for MoU reference codes and keyboard shortcuts (`⌘K`).
- **Tabular Numerals:** All KPIs, table numbers, dates, and INR currency values MUST use `tabular-nums`.

### Scale
- **Page / Brand Title:** `16px` (`font-semibold`, `tracking-tight`)
- **Section Heading:** `14px` (`font-semibold`)
- **Body / Table Cell:** `13px` (`leading-5`)
- **KPI Metric Value:** `22px` (`font-bold`, `tabular-nums`)
- **Micro Label / Column Header:** `11px` (`font-medium`, `uppercase`, `tracking-wider`, `text-slate-500`)

---

## 4. Layout & Spacing
- **Header Height:** `56px` fixed, single row.
- **Max Container Width:** Full-bleed operational grid up to `1600px` centered with `24px` horizontal padding (`16px` on mobile).
- **Card Radius:** `8px` (`rounded-lg`), `1px solid #E2E8F0`, no heavy drop shadows (`shadow-xs` max).
- **District Profile Drawer:** `560px` width on desktop, `100vw` on mobile, slides in cleanly from the right.
