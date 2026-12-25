-- CHECK IF RPC FUNCTIONS EXIST
-- Run this to verify if approve_task_proof and reject_task_proof functions are in your database

SELECT 
  routine_name,
  routine_type,
  data_type,
  CASE 
    WHEN routine_name = 'approve_task_proof' THEN '✅ Approve function EXISTS'
    WHEN routine_name = 'reject_task_proof' THEN '✅ Reject function EXISTS'
    ELSE '✅ Function found'
  END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('approve_task_proof', 'reject_task_proof')
ORDER BY routine_name;

-- If the query above returns NO ROWS, the functions don't exist!
-- You MUST run create-proof-rpc-functions.sql first!

-- Check total number of functions
SELECT 
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ NO FUNCTIONS FOUND - Run create-proof-rpc-functions.sql NOW!'
    WHEN COUNT(*) = 1 THEN '⚠️ Only 1 function found - Run create-proof-rpc-functions.sql to create both'
    WHEN COUNT(*) = 2 THEN '✅ BOTH functions exist - Ready to test!'
    ELSE 'Unknown state'
  END as overall_status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('approve_task_proof', 'reject_task_proof');
