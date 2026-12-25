-- Migrate existing applications from tasks table to task_applications table
-- This handles the old system where applicant_id was stored directly in tasks

-- First, let's see what we have (you can run this separately to check)
-- SELECT id, title, applicant_id, application_status, applied_at 
-- FROM public.tasks 
-- WHERE applicant_id IS NOT NULL;

-- Insert old applications into task_applications table
-- Only insert if they don't already exist (to avoid duplicates)
INSERT INTO public.task_applications (task_id, applicant_id, status, applied_at)
SELECT 
    t.id as task_id,
    t.applicant_id,
    CASE 
        WHEN t.application_status = 'applied' THEN 'pending'
        WHEN t.application_status = 'accepted' THEN 'approved'
        WHEN t.application_status = 'rejected' THEN 'rejected'
        ELSE 'pending'
    END as status,
    COALESCE(t.applied_at, t.created_at) as applied_at
FROM public.tasks t
WHERE t.applicant_id IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM public.task_applications ta
        WHERE ta.task_id = t.id 
        AND ta.applicant_id = t.applicant_id
    );

-- Verify the migration
SELECT 
    COUNT(*) as total_applications,
    status,
    COUNT(DISTINCT task_id) as unique_tasks,
    COUNT(DISTINCT applicant_id) as unique_applicants
FROM public.task_applications
GROUP BY status;
