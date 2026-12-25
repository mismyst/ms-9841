-- DEBUG: Check what's happening with proof submissions
-- Run this to see the actual data in your database

-- Show all accepted tasks with their proof status
SELECT 
  id,
  title,
  application_status,
  proof_status,
  CASE 
    WHEN proof_url IS NULL THEN '❌ No proof_url'
    WHEN proof_url = '' THEN '⚠️ Empty proof_url'
    ELSE '✅ Has proof_url (' || LENGTH(proof_url) || ' chars)'
  END as proof_url_check,
  CASE 
    WHEN proof_status IS NULL THEN '❌ proof_status is NULL'
    WHEN proof_status = 'pending_review' THEN '✅ Pending review - CORRECT!'
    ELSE '⚠️ Status: ' || proof_status
  END as status_check,
  created_at
FROM public.tasks
WHERE application_status = 'accepted'
ORDER BY created_at DESC
LIMIT 10;

-- Show proof submission details
SELECT 
  'Proof Submission Details' as info;
  
SELECT 
  id,
  title,
  proof_url IS NOT NULL as has_url,
  proof_status,
  proof_description,
  proof_submitted_at,
  rejection_reason
FROM public.tasks
WHERE proof_submitted_at IS NOT NULL
ORDER BY proof_submitted_at DESC
LIMIT 5;
