-- COMPREHENSIVE DIAGNOSTIC SCRIPT FOR PROOF SYSTEM
-- Run this in Supabase SQL Editor to diagnose proof display issues
-- Copy and paste the entire script and run it

-- ============================================
-- STEP 1: Check if proof columns exist in tasks table
-- ============================================
SELECT 
  'Checking proof columns in tasks table...' as step;

SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM 
  information_schema.columns
WHERE 
  table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason')
ORDER BY column_name;

-- If the above query returns 0 rows, you need to run the proof-system-migration.sql first!

-- ============================================
-- STEP 2: Check storage bucket exists
-- ============================================
SELECT 
  'Checking storage bucket...' as step;

SELECT 
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM 
  storage.buckets
WHERE 
  id = 'task-proofs';

-- If the above query returns 0 rows, you need to create the storage bucket!

-- ============================================
-- STEP 3: Check if any proofs have been uploaded
-- ============================================
SELECT 
  'Checking uploaded proof files...' as step;

SELECT 
  COUNT(*) as total_proof_files,
  pg_size_pretty(SUM(metadata->>'size')::bigint) as total_size
FROM 
  storage.objects
WHERE 
  bucket_id = 'task-proofs';

-- ============================================
-- STEP 4: Check tasks with proof data
-- ============================================
SELECT 
  'Checking tasks with proof data...' as step;

SELECT 
  id,
  title,
  LEFT(proof_url, 50) || '...' as proof_url_preview,
  proof_status,
  proof_submitted_at,
  application_status,
  user_id,
  applicant_id,
  LENGTH(proof_url) as url_length,
  CASE 
    WHEN proof_url IS NULL THEN '❌ No proof URL'
    WHEN proof_url = '' THEN '❌ Empty proof URL'
    WHEN LENGTH(proof_url) < 50 THEN '⚠️ URL seems too short'
    ELSE '✅ Has proof URL'
  END as proof_url_status
FROM 
  public.tasks
WHERE 
  application_status = 'accepted'
ORDER BY 
  proof_submitted_at DESC NULLS LAST
LIMIT 10;

-- ============================================
-- STEP 5: Check RLS policies on storage
-- ============================================
SELECT 
  'Checking storage RLS policies...' as step;

SELECT 
  policyname,
  cmd,
  qual
FROM 
  pg_policies
WHERE 
  tablename = 'objects'
  AND schemaname = 'storage'
ORDER BY policyname;

-- ============================================
-- STEP 6: Full task details for debugging
-- ============================================
SELECT 
  'Full task details with proof...' as step;

SELECT 
  t.id,
  t.title,
  t.proof_url,
  t.proof_status,
  t.proof_description,
  t.proof_submitted_at,
  t.application_status,
  t.status as task_status,
  p1.first_name || ' ' || p1.last_name as creator_name,
  p2.first_name || ' ' || p2.last_name as helper_name
FROM 
  public.tasks t
LEFT JOIN public.profiles p1 ON t.user_id = p1.id
LEFT JOIN public.profiles p2 ON t.applicant_id = p2.id
WHERE 
  t.proof_url IS NOT NULL
ORDER BY 
  t.proof_submitted_at DESC
LIMIT 5;

-- ============================================
-- DIAGNOSTIC SUMMARY
-- ============================================
SELECT 
  'DIAGNOSTIC SUMMARY' as summary;

SELECT 
  'Total tasks' as metric,
  COUNT(*) as value
FROM public.tasks
UNION ALL
SELECT 
  'Tasks with accepted status',
  COUNT(*)
FROM public.tasks
WHERE application_status = 'accepted'
UNION ALL
SELECT 
  'Tasks with proof submitted',
  COUNT(*)
FROM public.tasks
WHERE proof_url IS NOT NULL
UNION ALL
SELECT 
  'Tasks with pending review',
  COUNT(*)
FROM public.tasks
WHERE proof_status = 'pending_review'
UNION ALL
SELECT 
  'Files in task-proofs bucket',
  COUNT(*)
FROM storage.objects
WHERE bucket_id = 'task-proofs';
