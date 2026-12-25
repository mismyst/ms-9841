-- Create ratings table for giver-to-helper ratings
CREATE TABLE IF NOT EXISTS public.ratings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    giver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    helper_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(task_id, giver_id, helper_id)
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_ratings_helper_id ON public.ratings(helper_id);
CREATE INDEX IF NOT EXISTS idx_ratings_giver_id ON public.ratings(giver_id);
CREATE INDEX IF NOT EXISTS idx_ratings_task_id ON public.ratings(task_id);

-- Enable RLS
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view ratings (for displaying average ratings)
DROP POLICY IF EXISTS "Anyone can view ratings" ON public.ratings;
CREATE POLICY "Anyone can view ratings"
    ON public.ratings
    FOR SELECT
    USING (true);

-- Policy: Task givers can insert ratings for their tasks
DROP POLICY IF EXISTS "Givers can create ratings" ON public.ratings;
CREATE POLICY "Givers can create ratings"
    ON public.ratings
    FOR INSERT
    WITH CHECK (auth.uid() = giver_id);

-- Policy: Task givers can update their own ratings
DROP POLICY IF EXISTS "Givers can update own ratings" ON public.ratings;
CREATE POLICY "Givers can update own ratings"
    ON public.ratings
    FOR UPDATE
    USING (auth.uid() = giver_id);

-- Add average_rating and total_ratings columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS average_rating DECIMAL(3, 2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS total_ratings INTEGER DEFAULT 0;

-- Function to update user's average rating
CREATE OR REPLACE FUNCTION public.update_user_rating()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the helper's average rating and total count
    UPDATE public.profiles
    SET 
        average_rating = (
            SELECT COALESCE(AVG(rating), 0.0)
            FROM public.ratings
            WHERE helper_id = NEW.helper_id
        ),
        total_ratings = (
            SELECT COUNT(*)
            FROM public.ratings
            WHERE helper_id = NEW.helper_id
        )
    WHERE id = NEW.helper_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update rating when a new rating is inserted
DROP TRIGGER IF EXISTS on_rating_insert ON public.ratings;
CREATE TRIGGER on_rating_insert
    AFTER INSERT ON public.ratings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_user_rating();

-- Trigger to update rating when a rating is updated
DROP TRIGGER IF EXISTS on_rating_update ON public.ratings;
CREATE TRIGGER on_rating_update
    AFTER UPDATE ON public.ratings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_user_rating();

-- Function to update rating when a rating is deleted
CREATE OR REPLACE FUNCTION public.update_user_rating_on_delete()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the helper's average rating and total count after deletion
    UPDATE public.profiles
    SET 
        average_rating = (
            SELECT COALESCE(AVG(rating), 0.0)
            FROM public.ratings
            WHERE helper_id = OLD.helper_id
        ),
        total_ratings = (
            SELECT COUNT(*)
            FROM public.ratings
            WHERE helper_id = OLD.helper_id
        )
    WHERE id = OLD.helper_id;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update rating when a rating is deleted
DROP TRIGGER IF EXISTS on_rating_delete ON public.ratings;
CREATE TRIGGER on_rating_delete
    AFTER DELETE ON public.ratings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_user_rating_on_delete();
