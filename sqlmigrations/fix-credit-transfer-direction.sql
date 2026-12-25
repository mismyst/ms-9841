-- Fix Credit Transfer Direction
-- Previously: credits were incorrectly deducted from helpers on apply and given back to givers on proof approval.
-- New flow:
--   1. Helper applies          → No credit change
--   2. Giver approves helper   → Giver's credits moved to credits_held (escrow)
--   3. Giver rejects helper    → Giver's credits_held refunded
--   4. Proof approved          → Giver's credits_held → Helper's credits (reward points earned)

-- ============================================
-- Fix approve_task_proof RPC
-- ============================================
-- Transfers budget from GIVER's escrow (credits_held) to HELPER's credits
CREATE OR REPLACE FUNCTION approve_task_proof(task_id_param UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  task_record RECORD;
  giver_credits_held INTEGER;
  helper_new_credits INTEGER;
  result JSON;
BEGIN
  -- Get task details with lock to prevent race conditions
  SELECT * INTO task_record
  FROM public.tasks
  WHERE id = task_id_param
  FOR UPDATE;

  IF task_record IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF task_record.proof_status != 'pending_review' THEN
    RAISE EXCEPTION 'Task proof is not pending review';
  END IF;

  IF task_record.status != 'in_progress' THEN
    RAISE EXCEPTION 'Task is not in progress';
  END IF;

  -- Get giver's held credits
  SELECT credits_held INTO giver_credits_held
  FROM public.profiles
  WHERE id = task_record.user_id
  FOR UPDATE;

  -- Release from giver's escrow (credits_held)
  UPDATE public.profiles
  SET credits_held = GREATEST(0, credits_held - task_record.budget)
  WHERE id = task_record.user_id;

  -- Add reward points to helper (applicant)
  UPDATE public.profiles
  SET credits = credits + task_record.budget
  WHERE id = task_record.applicant_id;

  -- Get helper's updated balance for reporting
  SELECT credits INTO helper_new_credits
  FROM public.profiles
  WHERE id = task_record.applicant_id;

  -- Update task status
  UPDATE public.tasks
  SET
    status = 'completed',
    proof_status = 'approved',
    updated_at = NOW()
  WHERE id = task_id_param;

  -- Notifications are handled by the app layer (TypeScript) to avoid constraint issues.

  result := json_build_object(
    'success', true,
    'task_id', task_id_param,
    'credits_transferred', task_record.budget,
    'helper_new_balance', helper_new_credits
  );

  RETURN result;
END;
$$;

-- Re-grant execute permission
GRANT EXECUTE ON FUNCTION approve_task_proof TO authenticated;

-- ============================================
-- Also fix reject_task_proof to be safe
-- (No credit change needed on rejection —
--  credits stay in giver's credits_held
--  until they approve someone else or cancel.)
-- ============================================
-- Note: The reject_task_proof RPC is already correct — it only
-- updates proof_status to 'revision_required' and notifies the helper.
-- No credit changes happen on proof rejection (helper resubmits).
