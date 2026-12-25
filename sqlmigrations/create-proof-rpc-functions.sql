-- CREATE RPC FUNCTIONS FOR PROOF APPROVAL/REJECTION
-- These functions handle the complete workflow for approving or rejecting task proofs

-- ============================================
-- 1. APPROVE TASK PROOF FUNCTION
-- ============================================
-- This function:
-- - Updates task status to 'completed' and proof_status to 'approved'
-- - Transfers credits from helper to task giver
-- - Returns success

CREATE OR REPLACE FUNCTION approve_task_proof(task_id_param UUID)
RETURNS JSON AS $$
DECLARE
  task_record RECORD;
  giver_credits INTEGER;
  helper_credits INTEGER;
BEGIN
  -- Get task details
  SELECT * INTO task_record
  FROM tasks
  WHERE id = task_id_param;

  -- Check if task exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  -- Check if proof exists
  IF task_record.proof_url IS NULL THEN
    RAISE EXCEPTION 'No proof submitted for this task';
  END IF;

  -- Check if proof is pending review
  IF task_record.proof_status != 'pending_review' THEN
    RAISE EXCEPTION 'Proof is not pending review';
  END IF;

  -- Update task status and proof status
  UPDATE tasks
  SET 
    status = 'completed',
    proof_status = 'approved'
  WHERE id = task_id_param;

  -- Transfer credits: deduct from giver, add to helper
  -- Update giver (task creator) - deduct credits
  UPDATE profiles
  SET credits = credits - task_record.budget
  WHERE id = task_record.user_id;

  -- Update helper (applicant) - add credits
  UPDATE profiles
  SET credits = credits + task_record.budget
  WHERE id = task_record.applicant_id;

  -- Get updated credit balances for verification
  SELECT credits INTO giver_credits
  FROM profiles
  WHERE id = task_record.user_id;

  SELECT credits INTO helper_credits
  FROM profiles
  WHERE id = task_record.applicant_id;

  -- Return success with details
  RETURN json_build_object(
    'success', true,
    'task_id', task_id_param,
    'status', 'completed',
    'proof_status', 'approved',
    'credits_transferred', task_record.budget,
    'giver_new_balance', giver_credits,
    'helper_new_balance', helper_credits
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 2. REJECT TASK PROOF FUNCTION
-- ============================================
-- This function:
-- - Updates proof_status to 'revision_required'
-- - Stores rejection reason
-- - Keeps task status as 'in_progress'

CREATE OR REPLACE FUNCTION reject_task_proof(
  task_id_param UUID,
  rejection_reason_param TEXT
)
RETURNS JSON AS $$
DECLARE
  task_record RECORD;
BEGIN
  -- Get task details
  SELECT * INTO task_record
  FROM tasks
  WHERE id = task_id_param;

  -- Check if task exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  -- Check if proof exists
  IF task_record.proof_url IS NULL THEN
    RAISE EXCEPTION 'No proof submitted for this task';
  END IF;

  -- Check if proof is pending review
  IF task_record.proof_status != 'pending_review' THEN
    RAISE EXCEPTION 'Proof is not pending review';
  END IF;

  -- Update proof status and add rejection reason
  UPDATE tasks
  SET 
    proof_status = 'revision_required',
    rejection_reason = rejection_reason_param
  WHERE id = task_id_param;

  -- Return success
  RETURN json_build_object(
    'success', true,
    'task_id', task_id_param,
    'proof_status', 'revision_required',
    'rejection_reason', rejection_reason_param
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 3. VERIFY FUNCTIONS WERE CREATED
-- ============================================
SELECT 
  routine_name,
  routine_type,
  CASE 
    WHEN routine_name = 'approve_task_proof' THEN '✅ Approve function created'
    WHEN routine_name = 'reject_task_proof' THEN '✅ Reject function created'
  END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('approve_task_proof', 'reject_task_proof')
ORDER BY routine_name;

-- ============================================
-- 4. GRANT EXECUTE PERMISSIONS
-- ============================================
-- Allow authenticated users to call these functions
GRANT EXECUTE ON FUNCTION approve_task_proof(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION reject_task_proof(UUID, TEXT) TO authenticated;

SELECT '✅ RPC functions created! Now test the approve/reject buttons.' as result;
