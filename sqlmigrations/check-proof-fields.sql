-- Check if proof fields exist in tasks table
-- Run this in Supabase SQL Editor to verify the schema

SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM 
  information_schema.columns
WHERE 
  table_schema = 'public' 
  AND table_name = 'tasks'
  AND column_name IN ('proof_url', 'proof_status', 'proof_description', 'proof_submitted_at', 'rejection_reason');

-- Check if there are any tasks with proof data
SELECT 
  id,
  title,
  proof_url,
  proof_status,
  proof_description,
  proof_submitted_at,
  application_status
FROM 
  public.tasks
WHERE 
  proof_url IS NOT NULL
ORDER BY 
  proof_submitted_at DESC
LIMIT 10;
