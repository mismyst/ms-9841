# Supabase Tasks Table Setup

## Overview
This script creates the `tasks` table for storing user-posted tasks in the Supabase database.

## Table Structure

### Tasks Table
- **id**: UUID (Primary Key, auto-generated)
- **user_id**: UUID (Foreign Key to auth.users)
- **title**: TEXT (Task title, required)
- **description**: TEXT (Task description, required)
- **category**: TEXT (Task category/type, required)
- **budget**: DECIMAL(10, 2) (Task budget in currency, required)
- **location**: TEXT (Task location, required)
- **deadline**: TIMESTAMP (Optional deadline for task)
- **status**: TEXT (Task status: 'open', 'in_progress', 'completed', 'cancelled')
- **created_at**: TIMESTAMP (Auto-generated)
- **updated_at**: TIMESTAMP (Auto-updated on changes)

## How to Run the Migration

### Option 1: Using Supabase Dashboard (Recommended)
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy and paste the contents of `supabase-tasks-migration.sql`
5. Click **Run** to execute the migration

### Option 2: Using Supabase CLI
```bash
# Make sure you have Supabase CLI installed
# npm install -g supabase

# Login to Supabase
supabase login

# Link to your project (replace with your project ref)
supabase link --project-ref your-project-ref

# Run the migration
supabase db push
```

## Row Level Security (RLS) Policies

The migration includes the following security policies:

1. **View Open Tasks**: Anyone (authenticated users) can view tasks with status 'open', or their own tasks
2. **Create Tasks**: Users can only create tasks where they are the owner
3. **Update Tasks**: Users can only update their own tasks
4. **Delete Tasks**: Users can only delete their own tasks

## Verification

After running the migration, verify it worked:

1. Go to **Table Editor** in Supabase Dashboard
2. You should see a new table called `tasks`
3. Check the **Policies** tab to see the RLS policies
4. Try posting a task from the app to test

## Sample Data (Optional)

To add some test data, you can run:

```sql
-- Insert sample tasks (replace user_id with actual user UUID from your auth.users table)
INSERT INTO public.tasks (user_id, title, description, category, budget, location, status)
VALUES 
  ('your-user-uuid-here', 'Move Luggage', 'Need help moving luggage from hostel to station', 'Moving', 200, 'Anna University Campus', 'open'),
  ('your-user-uuid-here', 'Fix Laptop', 'Laptop screen repair needed urgently', 'Tech Support', 650, 'Main Campus', 'open'),
  ('your-user-uuid-here', 'Buy Groceries', 'Need someone to buy groceries from nearby store', 'Shopping', 150, 'Anna University', 'open'),
  ('your-user-uuid-here', 'Laundry Drop', 'Drop laundry to service and pick up', 'Errands', 100, 'Campus Area', 'open');
```

## Troubleshooting

### Error: relation "tasks" already exists
The table already exists. You can either:
- Drop the table first: `DROP TABLE IF EXISTS public.tasks CASCADE;`
- Or modify existing table structure as needed

### Error: permission denied
Make sure you're running the query as a user with proper permissions (service_role or postgres role).

### Tasks not showing in app
1. Check if RLS policies are enabled
2. Verify the user is authenticated
3. Check browser console for errors
4. Verify the foreign key relationship with profiles table exists

## Integration with Profiles

The tasks table references the profiles table created during user signup. Make sure:
- The profiles table exists
- Users are being created in profiles during signup
- The foreign key relationship is properly set up

## Next Steps

1. Run the migration script
2. Test creating a task from the app
3. Verify tasks appear in the Campus/Task Listing screen
4. Test RLS policies by trying to edit/delete tasks
