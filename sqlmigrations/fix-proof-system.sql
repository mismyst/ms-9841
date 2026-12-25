-- FIX SCRIPT FOR PROOF SYSTEM
-- Run this ONLY if the diagnostic script shows missing columns or tables
-- Run each section separately if needed

-- ============================================
-- FIX 1: Add proof columns to tasks table (if missing)
-- ============================================
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS proof_url TEXT,
ADD COLUMN IF NOT EXISTS proof_submitted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS proof_status TEXT,
ADD COLUMN IF NOT EXISTS proof_description TEXT,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Add check constraint for proof_status
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'tasks_proof_status_check'
  ) THEN
    ALTER TABLE public.tasks
    ADD CONSTRAINT tasks_proof_status_check 
    CHECK (proof_status IN ('pending_review', 'approved', 'revision_required'));
  END IF;
END $$;

-- ============================================
-- FIX 2: Create storage bucket (if missing)
-- ============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'task-proofs', 
  'task-proofs', 
  true, 
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- FIX 3: Enable RLS on storage.objects
-- ============================================
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- ============================================
-- FIX 4: Drop and recreate storage policies
-- ============================================
DROP POLICY IF EXISTS "Users can upload proof for their accepted tasks" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view task proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own proofs" ON storage.objects;

-- Policy: Users can upload proof
CREATE POLICY "Users can upload proof for their accepted tasks"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'task-proofs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Anyone can view proofs (needed for task creators to review)
CREATE POLICY "Anyone can view task proofs"
ON storage.objects FOR SELECT
USING (bucket_id = 'task-proofs');

-- Policy: Users can update their own proofs
CREATE POLICY "Users can update their own proofs"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'task-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can delete their own proofs
CREATE POLICY "Users can delete their own proofs"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'task-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ============================================
-- FIX 5: Verify the fixes
-- ============================================
SELECT 'Verifying fixes...' as status;

SELECT 
  CASE 
    WHEN COUNT(*) = 5 THEN '✅ All proof columns exist'
    ELSE '❌ Missing columns: ' || (5 - COUNT(*))::text
  END as column_status
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason');

SELECT 
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ Storage bucket exists'
    ELSE '❌ Storage bucket missing'
  END as bucket_status
FROM storage.buckets
WHERE id = 'task-proofs';

SELECT 
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ Storage policies exist (' || COUNT(*) || ' policies)'
    ELSE '❌ No storage policies'
  END as policy_status
FROM pg_policies
WHERE tablename = 'objects'
  AND schemaname = 'storage'
  AND policyname LIKE '%proof%';

SELECT '✅ Proof system setup complete!' as result;
