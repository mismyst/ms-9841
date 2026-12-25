# Proof Image Not Displaying - Troubleshooting Guide

## Problem
The helper can submit proof images successfully, but the giver (task creator) cannot see the proof image in the AcceptedTaskModal.

## Recent Fixes Applied

1. ✅ Fixed `proof_status` check: Changed from `'rejected'` to `'revision_required'` to match database constraints
2. ✅ Added debug console logs to track proof data flow
3. ✅ Verified Image component is properly imported in AcceptedTaskModal

## Diagnostic Steps

### Step 1: Run the Diagnostic Script

1. Open your **Supabase Dashboard** → SQL Editor
2. Open the file `diagnose-proof-system.sql`
3. Copy and paste the **entire script** into the SQL Editor
4. Click **Run**
5. Review the output carefully

The diagnostic will check:
- ✅ If proof columns exist in tasks table
- ✅ If storage bucket 'task-proofs' exists
- ✅ If any proof files have been uploaded
- ✅ If tasks have proof_url data
- ✅ If RLS policies are configured correctly

### Step 2: Check Console Logs

1. Open your Expo app
2. Open the browser console (or React Native debugger)
3. Look for these logs:
   - `"Fetched tasks:"` - Should show `hasProofUrl: true` for tasks with submitted proofs
   - `"AcceptedTaskModal - Task data:"` - Should show the actual `proof_url` value

**Example of what you should see:**
```javascript
Fetched tasks: [{
  title: "chk image",
  proof_url: "https://xxx.supabase.co/storage/v1/object/public/task-proofs/...",
  proof_status: "pending_review",
  hasProofUrl: true,
  ...
}]
```

### Step 3: Test Proof URL Directly

1. Copy the `proof_url` value from the console logs
2. Paste it into your browser
3. **Verify the image loads** in your browser

If the image **doesn't load** in the browser:
- ❌ The bucket permissions are wrong
- ❌ The file wasn't uploaded successfully
- → Run the **fix script** below

If the image **loads** in the browser but not in the app:
- ❌ The data isn't being passed to the modal correctly
- → Check the console logs more carefully

## Common Issues & Solutions

### Issue 1: Proof columns don't exist in tasks table

**Symptoms:** Diagnostic script shows 0 columns found

**Solution:**
1. Open `fix-proof-system.sql`
2. Run the entire script in Supabase SQL Editor
3. Restart your Expo app

### Issue 2: Storage bucket doesn't exist

**Symptoms:** 
- Error: "Bucket not found" in console
- Diagnostic shows no bucket

**Solution:**
1. Open `fix-proof-system.sql`
2. Run sections 2-4 (storage bucket and policies)
3. Or create bucket manually in Supabase Dashboard → Storage

### Issue 3: proof_url is NULL in database

**Symptoms:**
- Console logs show `proof_url: null` or `hasProofUrl: false`
- Diagnostic shows tasks but no proof_url values

**Solution:**
This means the proof submission is failing. Check:
1. Browser/app console for upload errors
2. Verify storage bucket exists and has correct policies
3. Run the fix script to ensure everything is set up

### Issue 4: proof_url exists but image doesn't display

**Symptoms:**
- Console logs show a valid proof_url
- Image loads in browser but not in app
- AcceptedTaskModal shows briefcase icon instead of image

**Solution:**
Check the Image component in the console:
```javascript
// Should log the proof_url
AcceptedTaskModal - Task data: {
  proof_url: "https://...",  // <-- This should be a full URL
  hasProofUrl: true,
  ...
}
```

If proof_url is present, the issue might be:
- Image component not rendering (check React Native Image docs)
- CORS issue with Supabase storage URL
- Image URL is malformed

### Issue 5: Using wrong proof status values

**Fixed:** Changed `'rejected'` to `'revision_required'` to match database constraints.

Valid proof_status values are:
- ✅ `'pending_review'` - Waiting for creator to review
- ✅ `'approved'` - Creator approved the proof
- ✅ `'revision_required'` - Creator requested changes
- ❌ `'rejected'` - **INVALID - Don't use this**

## Quick Fix Script

If diagnostic shows any issues, run this:

1. Open Supabase Dashboard → SQL Editor
2. Open `fix-proof-system.sql`
3. Run the entire script
4. Restart your Expo app with `r` in the terminal

## Testing the Fix

1. As a **helper**: Submit a proof with an image
2. Check console logs for confirmation:
   ```
   "Proof submitted successfully for task: xxx"
   "Upload successful: https://..."
   ```
3. As a **giver**: Click on the task
4. The AcceptedTaskModal should show:
   - ✅ The proof image at the top (not the briefcase icon)
   - ✅ "UNDER REVIEW" badge
   - ✅ "Review Proof" button (purple)

## Still Not Working?

If you've run all diagnostics and fixes and it's still not working:

1. **Share the output** of `diagnose-proof-system.sql`
2. **Share the console logs** showing the fetched task data
3. **Share a screenshot** of what you see in the AcceptedTaskModal
4. **Verify** the proof_url in your browser - does it load?

## Files Modified

- ✅ `components/AcceptedTaskModal.tsx` - Shows proof image if proof_url exists
- ✅ `components/screens/TasksScreen.tsx` - Fixed proof_status check, added debug logs
- ✅ New: `diagnose-proof-system.sql` - Comprehensive diagnostic
- ✅ New: `fix-proof-system.sql` - One-click fix for all issues
- ✅ New: `check-proof-fields.sql` - Quick column check
