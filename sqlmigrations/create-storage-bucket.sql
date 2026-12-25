-- Create Storage Bucket for Task Proofs
-- Run this in Supabase SQL Editor

-- Create the bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'task-proofs', 
  'task-proofs', 
  true, 
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can upload proof for their accepted tasks" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view task proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own proofs" ON storage.objects;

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
