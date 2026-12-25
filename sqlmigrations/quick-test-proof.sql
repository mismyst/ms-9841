-- QUICK TEST: Check if proof data exists
-- Run this in Supabase SQL Editor to see if setup is complete

-- Test 1: Check columns exist
SELECT 
  'Test 1: Checking if proof columns exist' as test;

SELECT column_name 
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason')
ORDER BY column_name;

-- Test 2: Check storage bucket exists  
SELECT 
  'Test 2: Checking if storage bucket exists' as test;

SELECT id, name, public, file_size_limit
FROM storage.buckets
WHERE id = 'task-proofs';

-- Test 3: Check for actual proof data
SELECT 
  'Test 3: Checking for tasks with proof data' as test;

SELECT 
  id,
  title,
  CASE 
    WHEN proof_url IS NULL THEN '❌ NULL'
    WHEN proof_url = '' THEN '❌ EMPTY'
    ELSE '✅ HAS URL (' || LENGTH(proof_url) || ' chars)'
  END as proof_url_status,
  proof_status,
  application_status
FROM public.tasks
WHERE application_status = 'accepted'
ORDER BY created_at DESC
LIMIT 5;

-- Test 4: Show the actual proof URLs (if any)
SELECT 
  'Test 4: Showing actual proof URLs' as test;

SELECT 
  title,
  LEFT(proof_url, 100) as proof_url_preview,
  proof_status
FROM public.tasks
WHERE proof_url IS NOT NULL
LIMIT 3;
