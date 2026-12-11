-- TechKnots Tamil Nadu Expansion Tracker
-- Idempotent PostgreSQL Schema, RLS Policies, Indexes, Triggers & Realtime

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT 'Team Member',
  email text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'coordinator' CHECK (role IN ('admin', 'coordinator', 'viewer')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure required columns exist if profiles was pre-created
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT 'Team Member';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'coordinator';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'coordinator')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP POLICY IF EXISTS "Profiles readable by authenticated users" ON public.profiles;
CREATE POLICY "Profiles readable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can update own profile or admin" ON public.profiles;
CREATE POLICY "Users can update own profile or admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.current_user_role() = 'admin')
  WITH CHECK (
    (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()))
    OR public.current_user_role() = 'admin'
  );

-- ============================================================================
-- 2. DISTRICTS (All 38 Tamil Nadu Districts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.districts (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  region text NOT NULL CHECK (region IN ('North', 'West', 'Central', 'South', 'Delta')),
  centroid_lat double precision NOT NULL,
  centroid_lng double precision NOT NULL,
  status text NOT NULL DEFAULT 'not_verified'
    CHECK (status IN ('mou_signed', 'in_discussion', 'contacted', 'not_signed', 'not_verified')),
  status_manual_override boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Districts readable by authenticated users" ON public.districts;
CREATE POLICY "Districts readable by authenticated users"
  ON public.districts FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Districts updatable by admin and coordinator" ON public.districts;
CREATE POLICY "Districts updatable by admin and coordinator"
  ON public.districts FOR UPDATE
  TO authenticated
  USING (public.current_user_role() IN ('admin', 'coordinator'))
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

-- ============================================================================
-- 3. INSTITUTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id text NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
  name text NOT NULL,
  institution_type text NOT NULL CHECK (
    institution_type IN (
      'Engineering College',
      'Arts & Science',
      'Polytechnic',
      'Deemed University',
      'State University',
      'School',
      'Skill Centre'
    )
  ),
  department text,
  contact_person text NOT NULL,
  designation text,
  mobile text,
  email text,
  pipeline_stage smallint NOT NULL DEFAULT 1 CHECK (pipeline_stage BETWEEN 1 AND 9),
  mou_status text NOT NULL DEFAULT 'not_signed'
    CHECK (mou_status IN ('signed', 'in_progress', 'not_signed', 'expired')),
  coe_status text NOT NULL DEFAULT 'none'
    CHECK (coe_status IN ('none', 'proposed', 'approved', 'active')),
  mou_signing_date date,
  mou_expiry_date date,
  last_followup_date date,
  next_followup_date date,
  programmes_conducted integer NOT NULL DEFAULT 0 CHECK (programmes_conducted >= 0),
  est_value_inr numeric(12, 2) NOT NULL DEFAULT 0 CHECK (est_value_inr >= 0),
  mou_doc_ref text,
  remarks text,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_institutions_district_id ON public.institutions(district_id);
CREATE INDEX IF NOT EXISTS idx_institutions_pipeline_stage ON public.institutions(pipeline_stage);

ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Institutions readable by authenticated users" ON public.institutions;
CREATE POLICY "Institutions readable by authenticated users"
  ON public.institutions FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Institutions insertable by admin and coordinator" ON public.institutions;
CREATE POLICY "Institutions insertable by admin and coordinator"
  ON public.institutions FOR INSERT
  TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

DROP POLICY IF EXISTS "Institutions updatable by admin and coordinator" ON public.institutions;
CREATE POLICY "Institutions updatable by admin and coordinator"
  ON public.institutions FOR UPDATE
  TO authenticated
  USING (public.current_user_role() IN ('admin', 'coordinator'))
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

DROP POLICY IF EXISTS "Institutions deletable by admin only" ON public.institutions;
CREATE POLICY "Institutions deletable by admin only"
  ON public.institutions FOR DELETE
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- ============================================================================
-- 4. FOLLOW-UPS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.follow_ups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  district_id text NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL,
  notes text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_follow_ups_scheduled_status ON public.follow_ups(scheduled_date, status);

ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Follow-ups readable by authenticated users" ON public.follow_ups;
CREATE POLICY "Follow-ups readable by authenticated users"
  ON public.follow_ups FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Follow-ups manageable by admin and coordinator" ON public.follow_ups;
CREATE POLICY "Follow-ups manageable by admin and coordinator"
  ON public.follow_ups FOR ALL
  TO authenticated
  USING (public.current_user_role() IN ('admin', 'coordinator'))
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

-- ============================================================================
-- 5. ACTIVITY LOGS (Immutable Audit Trail)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id text NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action_type text NOT NULL,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_district_created ON public.activity_logs(district_id, created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Activity logs readable by authenticated users" ON public.activity_logs;
CREATE POLICY "Activity logs readable by authenticated users"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Activity logs insertable by admin and coordinator" ON public.activity_logs;
CREATE POLICY "Activity logs insertable by admin and coordinator"
  ON public.activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

-- ============================================================================
-- 6. EXPANSION TARGETS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.expansion_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fiscal_year text NOT NULL UNIQUE,
  target_districts integer NOT NULL DEFAULT 38 CHECK (target_districts > 0),
  target_mous integer NOT NULL DEFAULT 50 CHECK (target_mous > 0),
  target_coes integer NOT NULL DEFAULT 2 CHECK (target_coes >= 0),
  target_value_inr numeric(14, 2) NOT NULL DEFAULT 5000000 CHECK (target_value_inr >= 0),
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.expansion_targets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Expansion targets readable by authenticated users" ON public.expansion_targets;
CREATE POLICY "Expansion targets readable by authenticated users"
  ON public.expansion_targets FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Expansion targets manageable by admin only" ON public.expansion_targets;
CREATE POLICY "Expansion targets manageable by admin only"
  ON public.expansion_targets FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- ============================================================================
-- 7. TRIGGERS (updated_at & automatic district status rollup)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_districts_updated_at ON public.districts;
CREATE TRIGGER trg_districts_updated_at
  BEFORE UPDATE ON public.districts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_institutions_updated_at ON public.institutions;
CREATE TRIGGER trg_institutions_updated_at
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_targets_updated_at ON public.expansion_targets;
CREATE TRIGGER trg_targets_updated_at
  BEFORE UPDATE ON public.expansion_targets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_district_status_from_institution()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_mou boolean;
  v_has_discussion boolean;
  v_has_contacted boolean;
  v_manual boolean;
BEGIN
  SELECT status_manual_override INTO v_manual
  FROM public.districts
  WHERE id = NEW.district_id;

  IF v_manual THEN
    RETURN NEW;
  END IF;

  SELECT
    EXISTS(SELECT 1 FROM public.institutions WHERE district_id = NEW.district_id AND (pipeline_stage >= 7 OR mou_status = 'signed')),
    EXISTS(SELECT 1 FROM public.institutions WHERE district_id = NEW.district_id AND pipeline_stage BETWEEN 3 AND 6),
    EXISTS(SELECT 1 FROM public.institutions WHERE district_id = NEW.district_id AND pipeline_stage = 2)
  INTO v_has_mou, v_has_discussion, v_has_contacted;

  IF v_has_mou THEN
    UPDATE public.districts SET status = 'mou_signed' WHERE id = NEW.district_id;
  ELSIF v_has_discussion THEN
    UPDATE public.districts SET status = 'in_discussion' WHERE id = NEW.district_id;
  ELSIF v_has_contacted THEN
    UPDATE public.districts SET status = 'contacted' WHERE id = NEW.district_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_district_status ON public.institutions;
CREATE TRIGGER trg_sync_district_status
  AFTER INSERT OR UPDATE OF pipeline_stage, mou_status ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.sync_district_status_from_institution();

-- ============================================================================
-- 8. SUPABASE REALTIME PUBLICATION (Idempotent)
-- ============================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['districts', 'institutions', 'follow_ups', 'activity_logs', 'expansion_targets']
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
