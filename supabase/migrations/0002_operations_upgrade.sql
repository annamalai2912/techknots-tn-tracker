-- TechKnots Tamil Nadu Expansion Tracker
-- Migration 0002: Programmes Delivery, Revenue Collection & Realtime

CREATE TABLE IF NOT EXISTS public.programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  district_id text NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL CHECK (
    category IN ('Workshop', 'Bootcamp', 'FDP', 'CoE Lab', 'Hackathon', 'Internship')
  ),
  trainer_name text,
  students_count integer NOT NULL DEFAULT 0 CHECK (students_count >= 0),
  start_date date NOT NULL,
  end_date date,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'ongoing', 'completed', 'cancelled')),
  invoiced_inr numeric(12, 2) NOT NULL DEFAULT 0 CHECK (invoiced_inr >= 0),
  collected_inr numeric(12, 2) NOT NULL DEFAULT 0 CHECK (collected_inr >= 0),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_programmes_institution ON public.programmes(institution_id);
CREATE INDEX IF NOT EXISTS idx_programmes_district ON public.programmes(district_id);
CREATE INDEX IF NOT EXISTS idx_programmes_status_date ON public.programmes(status, start_date DESC);

ALTER TABLE public.programmes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Programmes readable by authenticated users" ON public.programmes;
CREATE POLICY "Programmes readable by authenticated users"
  ON public.programmes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Programmes manageable by admin and coordinator" ON public.programmes;
CREATE POLICY "Programmes manageable by admin and coordinator"
  ON public.programmes FOR ALL
  TO authenticated
  USING (public.current_user_role() IN ('admin', 'coordinator'))
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

DROP TRIGGER IF EXISTS trg_programmes_updated_at ON public.programmes;
CREATE TRIGGER trg_programmes_updated_at
  BEFORE UPDATE ON public.programmes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'programmes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.programmes;
  END IF;
END $$;
