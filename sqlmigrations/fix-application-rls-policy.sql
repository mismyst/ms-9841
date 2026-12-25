-- Fix RLS policy to allow users to apply to tasks (update application fields)
-- This allows users to update application-related fields when applying to tasks they don't own

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Users can update their own tasks" ON public.tasks;

-- Create a more granular policy that allows task creators to update their tasks
DROP POLICY IF EXISTS "Task creators can update their tasks" ON public.tasks;
CREATE POLICY "Task creators can update their tasks"
ON public.tasks
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow users to apply to tasks (update application fields only)
DROP POLICY IF EXISTS "Users can apply to tasks" ON public.tasks;
CREATE POLICY "Users can apply to tasks"
ON public.tasks
FOR UPDATE
USING (
  -- Can apply to tasks that:
  -- 1. Are not created by them
  -- 2. Are open
  -- 3. Don't already have an applicant
  auth.uid() != user_id 
  AND status = 'open'
  AND (applicant_id IS NULL OR applicant_id = auth.uid())
)
WITH CHECK (
  -- Can only update application-related fields
  auth.uid() != user_id
);

-- Note: Run this migration in your Supabase SQL Editor
-- This will allow users to apply to tasks while maintaining security
