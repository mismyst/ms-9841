-- Add application_id field to tasks table
-- This stores the UUID of the user who applied to the task (same as applicant_id)
-- Used as a unique identifier for each application
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS application_id UUID DEFAULT NULL;

-- Create index for application_id for faster queries
CREATE INDEX IF NOT EXISTS idx_tasks_application_id ON public.tasks(application_id);

-- Note: Run this migration in your Supabase SQL Editor
-- When a user applies to a task, application_id will be set to their UUID (same as applicant_id)
