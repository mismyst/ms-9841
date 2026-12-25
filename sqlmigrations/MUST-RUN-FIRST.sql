-- CRITICAL: Must run this FIRST before testing proof submission
-- This adds the proof columns to your tasks table

-- Add proof columns to tasks table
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

-- Verify it worked
SELECT 
  CASE 
    WHEN COUNT(*) = 5 THEN '✅ SUCCESS: All proof columns exist'
    ELSE '❌ FAILED: Missing ' || (5 - COUNT(*))::text || ' columns'
  END as result
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason');

-- Show the columns
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason')
ORDER BY column_name;
