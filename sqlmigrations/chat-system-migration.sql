-- Chat System Migration
-- Creates temporary chat functionality that deletes when task is completed

-- Create conversations table (links tasks to chat threads)
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    helper_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one conversation per task
    CONSTRAINT unique_task_conversation UNIQUE (task_id)
);

-- Create messages table (stores chat messages)
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraint: content cannot be empty
    CONSTRAINT content_not_empty CHECK (length(trim(content)) > 0)
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_conversations_task_id ON public.conversations(task_id);
CREATE INDEX IF NOT EXISTS idx_conversations_creator_id ON public.conversations(creator_id);
CREATE INDEX IF NOT EXISTS idx_conversations_helper_id ON public.conversations(helper_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON public.messages(sent_at DESC);

-- Enable Row Level Security
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only conversation participants can view conversations
DROP POLICY IF EXISTS "Users can view their conversations" ON public.conversations;
CREATE POLICY "Users can view their conversations"
ON public.conversations
FOR SELECT
USING (auth.uid() = creator_id OR auth.uid() = helper_id);

-- RLS Policy: Only conversation participants can view messages
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON public.messages;
CREATE POLICY "Users can view messages in their conversations"
ON public.messages
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.conversations
        WHERE conversations.id = messages.conversation_id
        AND (conversations.creator_id = auth.uid() OR conversations.helper_id = auth.uid())
    )
);

-- RLS Policy: Only conversation participants can send messages
DROP POLICY IF EXISTS "Users can send messages in their conversations" ON public.messages;
CREATE POLICY "Users can send messages in their conversations"
ON public.messages
FOR INSERT
WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
        SELECT 1 FROM public.conversations
        WHERE conversations.id = conversation_id
        AND (conversations.creator_id = auth.uid() OR conversations.helper_id = auth.uid())
    )
);

-- RLS Policy: System can create conversations (for auto-creation on acceptance)
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
ON public.conversations
FOR INSERT
WITH CHECK (auth.uid() = creator_id OR auth.uid() = helper_id);

-- Enable Realtime for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Function to delete conversation and messages when task is completed
CREATE OR REPLACE FUNCTION public.delete_task_chat()
RETURNS TRIGGER AS $$
BEGIN
    -- Only delete chat when task status changes to 'completed'
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        -- Delete conversation (CASCADE will delete messages automatically)
        DELETE FROM public.conversations WHERE task_id = NEW.id;
        
        RAISE NOTICE 'Chat deleted for completed task: %', NEW.id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically delete chat when task is completed
DROP TRIGGER IF EXISTS trigger_delete_task_chat ON public.tasks;
CREATE TRIGGER trigger_delete_task_chat
    AFTER UPDATE ON public.tasks
    FOR EACH ROW
    EXECUTE FUNCTION public.delete_task_chat();

-- Grant permissions
GRANT ALL ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
GRANT ALL ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

-- Note: Run this migration in your Supabase SQL Editor
-- This creates the complete temporary chat system
