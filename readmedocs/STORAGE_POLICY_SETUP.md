# Storage Policy Setup via Supabase Dashboard

Since you can't create storage policies via SQL (permission error), follow these steps to set them up via the Dashboard UI:

## Step 1: Run the Simplified SQL Script

1. Open Supabase Dashboard → SQL Editor
2. Copy and paste **fix-proof-system-simple.sql**
3. Click **Run**
4. Verify you see:
   - ✅ All proof columns exist
   - ✅ Storage bucket exists

## Step 2: Set Up Storage Policies via UI

### Go to Storage Policies
1. In Supabase Dashboard, click **Storage** in the left sidebar
2. Click on the **task-proofs** bucket (if it doesn't exist, create it first - see Step 3)
3. Click the **Policies** tab at the top
4. You should see a list of RLS policies

### Create Policy 1: Upload Proof (INSERT)
1. Click **"New Policy"**
2. Select **"For full customization"** or **"Custom"**
3. Fill in:
   - **Policy Name**: `Users can upload proof for their accepted tasks`
   - **Policy Command**: `INSERT`
   - **Target Roles**: Leave default (authenticated)
   - **WITH CHECK expression**:
     ```sql
     bucket_id = 'task-proofs' AND (storage.foldername(name))[1] = auth.uid()::text
     ```
4. Click **Review** then **Save Policy**

### Create Policy 2: View Proofs (SELECT)
1. Click **"New Policy"** again
2. Fill in:
   - **Policy Name**: `Anyone can view task proofs`
   - **Policy Command**: `SELECT`
   - **Target Roles**: Leave default
   - **USING expression**:
     ```sql
     bucket_id = 'task-proofs'
     ```
3. Click **Review** then **Save Policy**

### Create Policy 3: Update Proof (UPDATE)
1. Click **"New Policy"** again
2. Fill in:
   - **Policy Name**: `Users can update their own proofs`
   - **Policy Command**: `UPDATE`
   - **USING expression**:
     ```sql
     bucket_id = 'task-proofs' AND (storage.foldername(name))[1] = auth.uid()::text
     ```
3. Click **Review** then **Save Policy**

### Create Policy 4: Delete Proof (DELETE)
1. Click **"New Policy"** again
2. Fill in:
   - **Policy Name**: `Users can delete their own proofs`
   - **Policy Command**: `DELETE`
   - **USING expression**:
     ```sql
     bucket_id = 'task-proofs' AND (storage.foldername(name))[1] = auth.uid()::text
     ```
3. Click **Review** then **Save Policy**

## Step 3: Create Bucket Manually (if needed)

If the bucket doesn't exist after running the SQL:

1. Go to **Storage** in Supabase Dashboard
2. Click **"Create a new bucket"**
3. Fill in:
   - **Bucket Name**: `task-proofs`
   - **Public bucket**: ✅ **Check this box** (IMPORTANT!)
   - **File size limit**: `50 MB`
   - **Allowed MIME types**: `image/jpeg, image/png, image/jpg, image/webp`
4. Click **"Create bucket"**
5. Then follow Step 2 to add the policies

## Step 4: Test Everything

1. **Restart your Expo app** (press `r` in terminal)
2. **As helper**: Submit a proof with an image
3. **As giver**: Open the task - you should see the proof image!

## Verification Checklist

After setup, verify:
- ✅ Bucket "task-proofs" exists in Storage
- ✅ Bucket is marked as "Public"
- ✅ 4 policies exist for the bucket (INSERT, SELECT, UPDATE, DELETE)
- ✅ Console shows `proof_url` when task is fetched
- ✅ Image displays in AcceptedTaskModal

## Quick Alternative: Use Template Policies

If the above seems complex, try this shortcut:

1. Go to Storage → task-proofs → Policies
2. Click **"New Policy"**
3. Look for **policy templates** (if available)
4. Choose:
   - "Allow public read access" for SELECT
   - "Allow authenticated uploads" for INSERT
5. For UPDATE and DELETE, use custom policies with the expressions above

## Still Having Issues?

If you can't create policies via UI either:
- Contact Supabase support or check their docs
- Your account might need admin privileges
- Try using the Supabase CLI instead
