-- CHECK RLS POLICIES ON TASKS TABLE
-- This will show if there are any policies blocking the update

-- Check if RLS is enabled on tasks table
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'tasks';

-- Show all RLS policies on tasks table
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  roles,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public' 
  AND tablename = 'tasks'
ORDER BY policyname;

-- Test if update is possible
SELECT 
  'Testing update permissions on tasks table' as test;

-- Show tasks that should be updatable by the helper
SELECT 
  t.id,
  t.title,
  t.applicant_id,
  t.application_status,
  t.proof_status,
  CASE 
    WHEN t.proof_status IS NULL THEN '⚠️ No proof_status yet'
    ELSE '✅ Has proof_status: ' || t.proof_status
  END as status_check
FROM public.tasks t
WHERE t.application_status = 'accepted'
ORDER BY t.created_at DESC
LIMIT 5;
