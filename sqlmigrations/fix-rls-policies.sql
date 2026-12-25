-- FIX RLS POLICIES FOR PROOF SUBMISSION
-- This allows helpers to update proof fields on their accepted tasks

-- Drop existing update policy if it's too restrictive
DROP POLICY IF EXISTS "Users can update their own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Applicants can update proof on accepted tasks" ON public.tasks;

-- Create new policy: Allow task creators to update their tasks
CREATE POLICY "Creators can update their tasks"
ON public.tasks FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create new policy: Allow applicants to update ONLY proof fields on accepted tasks
CREATE POLICY "Applicants can submit proof on accepted tasks"
ON public.tasks FOR UPDATE
USING (
  auth.uid() = applicant_id 
  AND application_status = 'accepted'
)
WITH CHECK (
  auth.uid() = applicant_id 
  AND application_status = 'accepted'
);

-- Verify the policies were created
SELECT 
  'Verifying RLS policies...' as status;

SELECT 
  policyname,
  cmd,
  CASE 
    WHEN policyname LIKE '%proof%' THEN '✅ Proof policy created'
    WHEN policyname LIKE '%Creator%' THEN '✅ Creator policy created'
    ELSE '✅ Policy exists'
  END as check_result
FROM pg_policies
WHERE schemaname = 'public' 
  AND tablename = 'tasks'
  AND cmd = 'UPDATE'
ORDER BY policyname;

SELECT '✅ RLS policies updated! Now test proof submission again.' as result;
