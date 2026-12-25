-- STEP 1: Verify current policies
-- Run this first to see what policies exist
SELECT schemaname, tablename, policyname, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'task_notifications';

-- STEP 2: Drop ALL existing policies on task_notifications
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'task_notifications' AND schemaname = 'public') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.task_notifications';
    END LOOP;
END $$;

-- STEP 3: Create new policies with correct permissions

-- Allow users to view their own notifications
CREATE POLICY "Users can view own notifications"
ON public.task_notifications FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Allow ANY authenticated user to create notifications (this is the fix!)
CREATE POLICY "Anyone can create notifications"
ON public.task_notifications FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow users to update their own notifications
CREATE POLICY "Users can update own notifications"
ON public.task_notifications FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own notifications
CREATE POLICY "Users can delete own notifications"
ON public.task_notifications FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- STEP 4: Verify new policies were created
SELECT policyname, cmd, qual::text, with_check::text
FROM pg_policies 
WHERE tablename = 'task_notifications'
ORDER BY policyname;
