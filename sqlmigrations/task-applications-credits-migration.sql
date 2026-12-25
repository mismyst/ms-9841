-- Add credits/points field to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 500;

-- Add application tracking fields to tasks table
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS applicant_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS application_status TEXT CHECK (application_status IN ('applied', 'accepted', 'rejected')) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS applied_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Create index for applicant_id
CREATE INDEX IF NOT EXISTS idx_tasks_applicant_id ON public.tasks(applicant_id);

-- Create index for application_status
CREATE INDEX IF NOT EXISTS idx_tasks_application_status ON public.tasks(application_status);

-- Update RLS policies to allow applicants to view their applied tasks
DROP POLICY IF EXISTS "Applicants can view their applied tasks" ON public.tasks;
CREATE POLICY "Applicants can view their applied tasks"
ON public.tasks
FOR SELECT
USING (auth.uid() = applicant_id);

-- Allow users to update tasks they applied to (for creator to accept/reject)
DROP POLICY IF EXISTS "Task creators can update application status" ON public.tasks;
CREATE POLICY "Task creators can update application status"
ON public.tasks
FOR UPDATE
USING (auth.uid() = user_id);

-- Create a notifications table for task notifications
CREATE TABLE IF NOT EXISTS public.task_notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    notification_type TEXT NOT NULL CHECK (notification_type IN ('task_applied', 'task_accepted', 'task_rejected', 'task_completed')),
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on user_id for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.task_notifications(user_id);

-- Create index on task_id for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_task_id ON public.task_notifications(task_id);

-- Enable RLS for notifications
ALTER TABLE public.task_notifications ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.task_notifications;
CREATE POLICY "Users can view their own notifications"
ON public.task_notifications
FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Anyone can insert notifications (system generated)
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.task_notifications;
CREATE POLICY "Anyone can insert notifications"
ON public.task_notifications
FOR INSERT
WITH CHECK (true);

-- Policy: Users can update their own notifications (mark as read)
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.task_notifications;
CREATE POLICY "Users can update their own notifications"
ON public.task_notifications
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
