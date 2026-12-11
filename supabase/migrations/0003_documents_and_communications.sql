-- TechKnots Tamil Nadu Expansion Tracker
-- Migration 0003: MoU Document Vault, Communication Logs & Storage Bucket

-- ============================================================================
-- 1. MOU & PARTNERSHIP DOCUMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.mou_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  district_id text NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  title text NOT NULL,
  doc_type text NOT NULL DEFAULT 'MoU' CHECK (
    doc_type IN ('MoU', 'Proposal', 'Invoice', 'CoE Charter', 'Other')
  ),
  file_path text NOT NULL,
  file_url text NOT NULL,
  file_size_bytes bigint NOT NULL DEFAULT 0,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mou_documents_institution ON public.mou_documents(institution_id);
CREATE INDEX IF NOT EXISTS idx_mou_documents_district ON public.mou_documents(district_id);

ALTER TABLE public.mou_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Documents readable by authenticated users" ON public.mou_documents;
CREATE POLICY "Documents readable by authenticated users"
  ON public.mou_documents FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Documents manageable by admin and coordinator" ON public.mou_documents;
CREATE POLICY "Documents manageable by admin and coordinator"
  ON public.mou_documents FOR ALL
  TO authenticated
  USING (public.current_user_role() IN ('admin', 'coordinator'))
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

-- ============================================================================
-- 2. COMMUNICATION LOGS (Calls, Visits, Emails, Demos)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.communication_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  district_id text NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (
    channel IN ('Call', 'Campus Visit', 'Email', 'WhatsApp', 'Online Demo')
  ),
  outcome text NOT NULL CHECK (
    outcome IN ('Interested', 'Callback', 'Proposal Requested', 'Not Reachable', 'Declined')
  ),
  notes text NOT NULL,
  logged_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comm_logs_institution ON public.communication_logs(institution_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_logs_district ON public.communication_logs(district_id, created_at DESC);

ALTER TABLE public.communication_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Communication logs readable by authenticated users" ON public.communication_logs;
CREATE POLICY "Communication logs readable by authenticated users"
  ON public.communication_logs FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Communication logs insertable by admin and coordinator" ON public.communication_logs;
CREATE POLICY "Communication logs insertable by admin and coordinator"
  ON public.communication_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'coordinator'));

-- ============================================================================
-- 3. SUPABASE STORAGE BUCKET (mou-documents)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('mou-documents', 'mou-documents', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can read mou-documents" ON storage.objects;
CREATE POLICY "Authenticated users can read mou-documents"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'mou-documents');

DROP POLICY IF EXISTS "Coordinators and admins can upload mou-documents" ON storage.objects;
CREATE POLICY "Coordinators and admins can upload mou-documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'mou-documents'
    AND public.current_user_role() IN ('admin', 'coordinator')
  );

DROP POLICY IF EXISTS "Admins can delete mou-documents" ON storage.objects;
CREATE POLICY "Admins can delete mou-documents"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'mou-documents'
    AND public.current_user_role() = 'admin'
  );

-- ============================================================================
-- 4. REALTIME PUBLICATION
-- ============================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['mou_documents', 'communication_logs']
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
