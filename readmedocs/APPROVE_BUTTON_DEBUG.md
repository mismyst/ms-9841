# PROOF APPROVAL TROUBLESHOOTING GUIDE

## Problem: Approve button does nothing, no errors in console

### Step 1: CHECK IF RPC FUNCTIONS EXIST ⚠️ CRITICAL
Run `check-rpc-functions.sql` in Supabase SQL Editor.

**If it says "NO FUNCTIONS FOUND":**
- You MUST run `create-proof-rpc-functions.sql` first!
- The approve/reject buttons CANNOT work without these functions

### Step 2: VERIFY BUTTON CLICK IS REGISTERED
After running the SQL functions, restart your app and test:

1. Open ProofReviewModal
2. Click the "Approve" button
3. Look in console for: `🔵 APPROVE BUTTON CLICKED!`

**If you DON'T see this log:**
- The button click isn't being registered
- Check if the modal is actually ProofReviewModal (not AcceptedTaskModal)

**If you DO see this log:**
- Continue to next step

### Step 3: CONFIRM ALERT DIALOG
After clicking Approve:
- You should see a confirmation dialog
- Click "Approve" (not Cancel!)
- Look for: `✅ User confirmed approval in Alert!`

**If you DON'T see the Alert dialog:**
- React Native Alert might not work on web
- See Step 5 for web workaround

### Step 4: CHECK FOR RPC ERRORS
After clicking "Approve" in the confirmation:
- Look for: `🔧 approveTaskProof called with taskId:`
- Then either: `✅ Proof approved successfully!` OR `❌ RPC error`

**Common RPC errors:**
- "function approve_task_proof does not exist" → Run create-proof-rpc-functions.sql
- "insufficient_privilege" → Run GRANT commands in create-proof-rpc-functions.sql
- "Task not found" → Task ID is wrong
- "No proof submitted" → proof_url is NULL
- "Proof is not pending review" → proof_status is not 'pending_review'

### Step 5: WEB PLATFORM WORKAROUND (if using web)
If testing on web and Alert doesn't work:

Add this temporary test button to components/ProofReviewModal.tsx:

```tsx
{/* TEMPORARY TEST - Remove after debugging */}
<Pressable
  style={{
    backgroundColor: 'red',
    padding: 20,
    margin: 20,
  }}
  onPress={async () => {
    console.log('🧪 DIRECT TEST - Calling approveTaskProof');
    try {
      const result = await approveTaskProof(task?.id || '');
      console.log('✅ Result:', result);
      Alert.alert('Success!', JSON.stringify(result));
    } catch (error: any) {
      console.error('❌ Error:', error);
      Alert.alert('Error', error?.message || 'Failed');
    }
  }}
>
  <Text style={{ color: 'white', fontWeight: 'bold' }}>
    TEST APPROVE (DEBUG)
  </Text>
</Pressable>
```

### Step 6: DATABASE VERIFICATION
After successful approval, run this SQL:

```sql
SELECT 
  id,
  title,
  status,
  proof_status,
  budget,
  completed_at
FROM tasks
WHERE id = 'YOUR_TASK_ID_HERE';
```

Should show:
- status = 'completed'
- proof_status = 'approved'
- completed_at = (timestamp)

### Step 7: CREDIT VERIFICATION
Check if credits transferred:

```sql
SELECT 
  id,
  email,
  credits
FROM profiles
WHERE id IN (
  SELECT user_id FROM tasks WHERE id = 'YOUR_TASK_ID_HERE'
  UNION
  SELECT applicant_id FROM tasks WHERE id = 'YOUR_TASK_ID_HERE'
);
```

---

## Quick Checklist

- [ ] Ran `create-proof-rpc-functions.sql` in Supabase
- [ ] Restarted Expo app
- [ ] See `🔵 APPROVE BUTTON CLICKED!` when clicking button
- [ ] See confirmation Alert dialog
- [ ] Click "Approve" in the dialog (not Cancel)
- [ ] See `✅ User confirmed approval in Alert!`
- [ ] See `🔧 approveTaskProof called with taskId:`
- [ ] See `✅ Proof approved successfully!`

If ANY step fails, that's where the problem is!
