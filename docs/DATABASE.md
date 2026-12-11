# Database Schema & Data Model
**Engine:** PostgreSQL 15+ (Supabase)  
**Extensions:** `pgcrypto` (for `gen_random_uuid()`)  

---

## 1. Entity-Relationship Overview

- `profiles` (1) ──< (N) `institutions` (`assigned_to`)
- `districts` (1) ──< (N) `institutions` (`district_id`)
- `institutions` (1) ──< (N) `follow_ups` (`institution_id`)
- `districts` (1) ──< (N) `follow_ups` (`district_id`)
- `districts` (1) ──< (N) `activity_logs` (`district_id`)
- `institutions` (1) ──< (N) `activity_logs` (`institution_id`)
- `expansion_targets` (standalone FY configuration table)

---

## 2. Tables & Columns

### `profiles`
Linked to `auth.users(id)` via trigger on user creation.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | |
| `full_name` | `text` | `NOT NULL` | |
| `email` | `text` | `NOT NULL UNIQUE` | |
| `role` | `text` | `NOT NULL CHECK (role IN ('admin', 'coordinator', 'viewer')) DEFAULT 'coordinator'` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### `districts`
Pre-seeded with all **38 districts of Tamil Nadu**.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `text` | `PRIMARY KEY` | Slug e.g. `chennai`, `coimbatore`, `chengalpattu` |
| `name` | `text` | `NOT NULL UNIQUE` | Display name e.g. `Chennai` |
| `region` | `text` | `NOT NULL` | `North`, `West`, `Central`, `South`, `Delta` |
| `centroid_lat` | `double precision` | `NOT NULL` | For map label & zoom |
| `centroid_lng` | `double precision` | `NOT NULL` | For map label & zoom |
| `status` | `text` | `NOT NULL DEFAULT 'not_verified'` | `mou_signed`, `in_discussion`, `contacted`, `not_signed`, `not_verified` |
| `status_manual_override` | `boolean` | `NOT NULL DEFAULT false` | Prevents auto-rollup from overwriting manual admin status |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### `institutions`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `district_id` | `text` | `NOT NULL REFERENCES districts(id) ON DELETE RESTRICT` | |
| `name` | `text` | `NOT NULL` | |
| `institution_type` | `text` | `NOT NULL` | `Engineering College`, `Arts & Science`, `Polytechnic`, `Deemed University`, `State University`, `School`, `Skill Centre` |
| `department` | `text` | `NULL` | e.g. `ECE / Robotics` |
| `contact_person` | `text` | `NOT NULL` | |
| `designation` | `text` | `NULL` | |
| `mobile` | `text` | `NULL` | |
| `email` | `text` | `NULL` | |
| `pipeline_stage` | `smallint` | `NOT NULL DEFAULT 1 CHECK (pipeline_stage BETWEEN 1 AND 9)` | 1–9 stages |
| `mou_status` | `text` | `NOT NULL DEFAULT 'not_signed'` | `signed`, `in_progress`, `not_signed`, `expired` |
| `coe_status` | `text` | `NOT NULL DEFAULT 'none'` | `none`, `proposed`, `approved`, `active` |
| `mou_signing_date` | `date` | `NULL` | |
| `mou_expiry_date` | `date` | `NULL` | |
| `last_followup_date` | `date` | `NULL` | |
| `next_followup_date` | `date` | `NULL` | |
| `programmes_conducted` | `integer` | `NOT NULL DEFAULT 0 CHECK (programmes_conducted >= 0)` | |
| `est_value_inr` | `numeric(12, 2)` | `NOT NULL DEFAULT 0 CHECK (est_value_inr >= 0)` | |
| `mou_doc_ref` | `text` | `NULL` | Reference ID / URL |
| `remarks` | `text` | `NULL` | |
| `assigned_to` | `uuid` | `NULL REFERENCES profiles(id) ON DELETE SET NULL` | |
| `created_by` | `uuid` | `NULL REFERENCES profiles(id) ON DELETE SET NULL` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### `follow_ups`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `institution_id` | `uuid` | `NOT NULL REFERENCES institutions(id) ON DELETE CASCADE` | |
| `district_id` | `text` | `NOT NULL REFERENCES districts(id) ON DELETE CASCADE` | |
| `scheduled_date` | `date` | `NOT NULL` | |
| `notes` | `text` | `NOT NULL` | |
| `status` | `text` | `NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled'))` | |
| `assigned_to` | `uuid` | `NULL REFERENCES profiles(id) ON DELETE SET NULL` | |
| `completed_at` | `timestamptz` | `NULL` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### `activity_logs`
Immutable audit trail of actions.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `district_id` | `text` | `NOT NULL REFERENCES districts(id) ON DELETE CASCADE` | |
| `institution_id` | `uuid` | `NULL REFERENCES institutions(id) ON DELETE SET NULL` | |
| `actor_id` | `uuid` | `NULL REFERENCES profiles(id) ON DELETE SET NULL` | |
| `action_type` | `text` | `NOT NULL` | `institution_created`, `stage_changed`, `district_status_changed`, `followup_completed`, `mou_signed` |
| `summary` | `text` | `NOT NULL` | Human-readable event description |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### `expansion_targets`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `fiscal_year` | `text` | `NOT NULL UNIQUE` | e.g. `FY 2026-27` |
| `target_districts` | `integer` | `NOT NULL DEFAULT 38` | |
| `target_mous` | `integer` | `NOT NULL DEFAULT 50` | |
| `target_coes` | `integer` | `NOT NULL DEFAULT 2` | |
| `target_value_inr` | `numeric(14, 2)` | `NOT NULL DEFAULT 5000000` | |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

---

## 3. Indexes & Triggers
- **Indexes:**
  - `idx_institutions_district_id` on `institutions(district_id)`
  - `idx_institutions_pipeline_stage` on `institutions(pipeline_stage)`
  - `idx_follow_ups_scheduled_status` on `follow_ups(scheduled_date, status)`
  - `idx_activity_logs_district_created` on `activity_logs(district_id, created_at DESC)`
- **Triggers:**
  - `set_updated_at()` on `districts`, `institutions`, `expansion_targets`.
  - `sync_district_status_from_institution()` after `INSERT OR UPDATE OF pipeline_stage, mou_status ON institutions`: automatically promotes district status to `mou_signed` when any institution has `pipeline_stage >= 7` or `mou_status = 'signed'` (unless `status_manual_override = true`).
