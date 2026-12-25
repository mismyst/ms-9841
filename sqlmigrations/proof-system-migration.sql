-- Proof System and Escrow Credits Migration
-- Run this migration to add proof submission functionality and credit escrow system

-- Add proof-related fields to tasks table
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS proof_url TEXT,
ADD COLUMN IF NOT EXISTS proof_submitted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS proof_status TEXT CHECK (proof_status IN ('pending_review', 'approved', 'revision_required')),
ADD COLUMN IF NOT EXISTS proof_description TEXT,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Add credits_held field to profiles table for escrow system
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS credits_held INTEGER DEFAULT 0;

-- Create Supabase Storage bucket for task proofs (run in Supabase Dashboard SQL Editor)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'task-proofs', 
  'task-proofs', 
  true, 
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- RLS Policy: Users can upload proof for their own tasks
CREATE POLICY "Users can upload proof for their accepted tasks"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'task-proofs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS Policy: Anyone can view proofs (needed for task creators to review)
CREATE POLICY "Anyone can view task proofs"
ON storage.objects FOR SELECT
USING (bucket_id = 'task-proofs');

-- RLS Policy: Users can update their own proof uploads (for resubmission)
CREATE POLICY "Users can update their own proofs"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'task-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS Policy: Users can delete their own proof uploads
CREATE POLICY "Users can delete their own proofs"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'task-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Create RPC function for atomic proof approval (credits transfer + status update)
CREATE OR REPLACE FUNCTION approve_task_proof(task_id_param UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  task_record RECORD;
  helper_credits_held INTEGER;
  creator_credits INTEGER;
  result JSON;
BEGIN
  -- Get task details with lock to prevent race conditions
  SELECT * INTO task_record
  FROM public.tasks
  WHERE id = task_id_param
  FOR UPDATE;

  -- Verify task exists and is in correct state
  IF task_record IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF task_record.proof_status != 'pending_review' THEN
    RAISE EXCEPTION 'Task proof is not pending review';
  END IF;

  IF task_record.status != 'in_progress' THEN
    RAISE EXCEPTION 'Task is not in progress';
  END IF;

  -- Get helper's held credits
  SELECT credits_held INTO helper_credits_held
  FROM public.profiles
  WHERE id = task_record.applicant_id
  FOR UPDATE;

  -- Get creator's current credits
  SELECT credits INTO creator_credits
  FROM public.profiles
  WHERE id = task_record.user_id
  FOR UPDATE;

  -- Transfer credits from escrow to creator
  UPDATE public.profiles
  SET credits_held = credits_held - task_record.budget
  WHERE id = task_record.applicant_id;

  UPDATE public.profiles
  SET credits = credits + task_record.budget
  WHERE id = task_record.user_id;

  -- Update task status
  UPDATE public.tasks
  SET 
    status = 'completed',
    proof_status = 'approved',
    updated_at = NOW()
  WHERE id = task_id_param;

  -- Create notification for helper
  INSERT INTO public.task_notifications (user_id, task_id, type, message, created_at)
  VALUES (
    task_record.applicant_id,
    task_id_param,
    'proof_approved',
    'Your proof has been approved for task: ' || task_record.title,
    NOW()
  );

  -- Return success result
  result := json_build_object(
    'success', true,
    'task_id', task_id_param,
    'credits_transferred', task_record.budget
  );

  RETURN result;
END;
$$;

-- Create RPC function for rejecting proof (request revisions)
CREATE OR REPLACE FUNCTION reject_task_proof(
  task_id_param UUID,
  rejection_reason_param TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  task_record RECORD;
  result JSON;
BEGIN
  -- Get task details
  SELECT * INTO task_record
  FROM public.tasks
  WHERE id = task_id_param
  FOR UPDATE;

  -- Verify task exists and is in correct state
  IF task_record IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF task_record.proof_status != 'pending_review' THEN
    RAISE EXCEPTION 'Task proof is not pending review';
  END IF;

  -- Update task with rejection reason
  UPDATE public.tasks
  SET 
    proof_status = 'revision_required',
    rejection_reason = rejection_reason_param,
    updated_at = NOW()
  WHERE id = task_id_param;

  -- Create notification for helper
  INSERT INTO public.task_notifications (user_id, task_id, type, message, created_at)
  VALUES (
    task_record.applicant_id,
    task_id_param,
    'proof_rejected',
    'Changes requested for task: ' || task_record.title,
    NOW()
  );

  -- Return success result
  result := json_build_object(
    'success', true,
    'task_id', task_id_param,
    'status', 'revision_required'
  );

  RETURN result;
END;
$$;

-- Grant execute permissions on RPC functions
GRANT EXECUTE ON FUNCTION approve_task_proof TO authenticated;
GRANT EXECUTE ON FUNCTION reject_task_proof TO authenticated;

-- Add comments for documentation
COMMENT ON COLUMN public.tasks.proof_url IS 'Supabase storage URL for proof image submitted by helper';
COMMENT ON COLUMN public.tasks.proof_submitted_at IS 'Timestamp when helper submitted proof';
COMMENT ON COLUMN public.tasks.proof_status IS 'Status of proof: pending_review, approved, or revision_required';
COMMENT ON COLUMN public.tasks.proof_description IS 'Optional description provided by helper with proof submission';
COMMENT ON COLUMN public.tasks.rejection_reason IS 'Reason provided by creator when requesting proof revisions';
COMMENT ON COLUMN public.profiles.credits_held IS 'Credits held in escrow for applied/accepted tasks';
