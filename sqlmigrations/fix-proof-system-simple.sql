-- SIMPLIFIED FIX SCRIPT FOR PROOF SYSTEM
-- This script only includes the parts you can run with your permissions

-- ============================================
-- PART 1: Add proof columns to tasks table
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
-- PART 2: Create storage bucket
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
-- PART 3: Verify the setup
-- ============================================
SELECT 'Verifying setup...' as status;

SELECT 
  CASE 
    WHEN COUNT(*) = 5 THEN '✅ All proof columns exist'
    ELSE '❌ Missing columns: ' || (5 - COUNT(*))::text
  END as result
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason');

SELECT 
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ Storage bucket exists'
    ELSE '❌ Storage bucket missing'
  END as result
FROM storage.buckets
WHERE id = 'task-proofs';

SELECT '✅ Database setup complete! Now set up storage policies via Dashboard UI.' as result;
