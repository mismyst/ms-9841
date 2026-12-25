-- Create task_applications table to support multiple applicants per task
CREATE TABLE IF NOT EXISTS public.task_applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    applicant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    responded_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(task_id, applicant_id)
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_task_applications_task_id ON public.task_applications(task_id);
CREATE INDEX IF NOT EXISTS idx_task_applications_applicant_id ON public.task_applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_task_applications_status ON public.task_applications(status);

-- Enable RLS
ALTER TABLE public.task_applications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view applications for tasks they created
DROP POLICY IF EXISTS "Task creators can view applications" ON public.task_applications;
CREATE POLICY "Task creators can view applications"
ON public.task_applications
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.tasks 
        WHERE tasks.id = task_applications.task_id 
        AND tasks.user_id = auth.uid()
    )
);

-- Users can view their own applications
DROP POLICY IF EXISTS "Users can view their own applications" ON public.task_applications;
CREATE POLICY "Users can view their own applications"
ON public.task_applications
FOR SELECT
USING (auth.uid() = applicant_id);

-- Users can create applications
DROP POLICY IF EXISTS "Users can create applications" ON public.task_applications;
CREATE POLICY "Users can create applications"
ON public.task_applications
FOR INSERT
WITH CHECK (auth.uid() = applicant_id);

-- Task creators can update application status
DROP POLICY IF EXISTS "Task creators can update applications" ON public.task_applications;
CREATE POLICY "Task creators can update applications"
ON public.task_applications
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.tasks 
        WHERE tasks.id = task_applications.task_id 
        AND tasks.user_id = auth.uid()
    )
);

-- Users can delete their own pending applications
DROP POLICY IF EXISTS "Users can delete own pending applications" ON public.task_applications;
CREATE POLICY "Users can delete own pending applications"
ON public.task_applications
FOR DELETE
USING (auth.uid() = applicant_id AND status = 'pending');
