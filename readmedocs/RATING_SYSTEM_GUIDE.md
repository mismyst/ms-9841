# Rating System Implementation Guide

This guide explains the rating system implementation and how to integrate the new components into your application.

## Overview

The rating system allows task givers to rate helpers after task completion. The implementation includes:

1. **Database**: A `ratings` table to store ratings and automatic calculation of average ratings
2. **UI Components**: Four new modals for handling the post-completion flow
3. **Updated Components**: ApplicationsListModal now displays helper ratings

## Files Created

### 1. Database Migration: `ratings-system-migration.sql`
- Creates `ratings` table with task_id, giver_id, helper_id, rating (1-5), and optional comment
- Adds `average_rating` and `total_ratings` columns to `profiles` table
- Implements triggers to automatically update user ratings when ratings are inserted/updated/deleted
- Sets up Row Level Security (RLS) policies

**To apply**: Run this SQL file in your Supabase SQL editor or via migration tool.

### 2. TaskCompletionModal.tsx
Shows the completed task details with "Clear Payment" button (matches Reference Image 1).

**Features**:
- Displays task details with COMPLETED status
- Shows helper's name and rating (if available)
- "Clear Payment" button to transfer credits
- Fetches helper's rating from profiles table

### 3. PaymentSuccessModal.tsx
Displays payment success confirmation (matches Reference Image 2).

**Features**:
- Success badge with checkmark
- Shows amount sent
- "Rate Helper" button
- "Back home" button

### 4. RatingModal.tsx
Allows the giver to rate the helper (1-5 stars) with optional comment.

**Features**:
- 5-star rating system
- Optional feedback text
- Skip option
- Inserts rating into database

### 5. Updated ApplicationsListModal.tsx
Now displays helper ratings alongside their applications.

**Updates**:
- Fetches `average_rating` and `total_ratings` from profiles
- Displays star rating under "Verified Student" badge
- Shows rating score (e.g., "Rated 4.5")

## Integration Flow

Here's how to integrate the new components into your existing task flow:

### Current Flow (Before):
1. Helper submits proof → ProofReviewModal
2. Creator approves proof → Payment transfers immediately
3. Task marked as completed

### New Flow (After):
```
1. Helper submits proof
   ↓
2. Creator reviews proof in ProofReviewModal
   ↓
3. Creator approves proof
   ↓
4. Show TaskCompletionModal (task status: "completed", but payment not sent yet)
   ↓
5. Creator clicks "Clear Payment"
   ↓
6. Show PaymentSuccessModal
   ↓
7. Creator clicks "Rate Helper"
   ↓
8. Show RatingModal
   ↓
9. Creator submits rating or skips
   ↓
10. Return to home/task list
```

## Implementation Steps

### Step 1: Run the Database Migration
```sql
-- Run in Supabase SQL Editor
-- Path: ratings-system-migration.sql
```

### Step 2: Update ProofReviewModal
Modify the approval flow to use the new modal sequence:

```tsx
// In ProofReviewModal.tsx or the parent component that manages task states
import TaskCompletionModal from './TaskCompletionModal';
import PaymentSuccessModal from './PaymentSuccessModal';
import RatingModal from './RatingModal';

// Add state management
const [showTaskCompletion, setShowTaskCompletion] = useState(false);
const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
const [showRating, setShowRating] = useState(false);
const [completedTask, setCompletedTask] = useState<Task | null>(null);

// After proof approval in ProofReviewModal
const handleProofApproved = (task: Task) => {
  // Update task status to 'completed' (without payment yet)
  // Then show TaskCompletionModal
  setCompletedTask(task);
  setShowTaskCompletion(true);
};

// Render the modals
<TaskCompletionModal
  visible={showTaskCompletion}
  task={completedTask}
  onClose={() => setShowTaskCompletion(false)}
  onPaymentComplete={() => {
    setShowTaskCompletion(false);
    setShowPaymentSuccess(true);
  }}
/>

<PaymentSuccessModal
  visible={showPaymentSuccess}
  amount={completedTask?.budget || 0}
  onRateHelper={() => {
    setShowPaymentSuccess(false);
    setShowRating(true);
  }}
  onBackHome={() => {
    setShowPaymentSuccess(false);
    // Navigate to home/refresh task list
  }}
/>

<RatingModal
  visible={showRating}
  taskId={completedTask?.id || ''}
  helperId={completedTask?.applicant_id || ''}
  helperName="Helper Name" // Get from task data
  onClose={() => {
    setShowRating(false);
    // Navigate to home/refresh task list
  }}
  onSubmit={() => {
    setShowRating(false);
    // Navigate to home/refresh task list
  }}
/>
```

### Step 3: Update TasksScreen or Parent Component
The parent component that manages all these modals should coordinate the flow:

```tsx
// Example in TasksScreen.tsx or similar
const [modalFlow, setModalFlow] = useState<'none' | 'completion' | 'payment' | 'rating'>('none');
const [selectedTask, setSelectedTask] = useState<Task | null>(null);

// When task is completed (proof approved)
const handleTaskCompleted = (task: Task) => {
  setSelectedTask(task);
  setModalFlow('completion');
};

// Modal flow handlers
const handlePaymentCleared = () => {
  setModalFlow('payment');
};

const handleRateRequest = () => {
  setModalFlow('rating');
};

const handleFlowComplete = () => {
  setModalFlow('none');
  setSelectedTask(null);
  refreshTasks(); // Refresh task list
};
```

## Database Schema

### ratings table
```sql
id              UUID PRIMARY KEY
task_id         UUID REFERENCES tasks(id)
giver_id        UUID REFERENCES profiles(id)
helper_id       UUID REFERENCES profiles(id)
rating          INTEGER (1-5)
comment         TEXT (optional)
created_at      TIMESTAMP
updated_at      TIMESTAMP
```

### profiles table (new columns)
```sql
average_rating  DECIMAL(3,2) DEFAULT 0.0
total_ratings   INTEGER DEFAULT 0
```

## Usage Examples

### Fetching User Ratings
```tsx
const { data } = await supabase
  .from('profiles')
  .select('average_rating, total_ratings')
  .eq('id', userId)
  .single();

// Display: "Rated 4.5 ★★★★★" if rating exists
```

### Submitting a Rating
```tsx
const { error } = await supabase
  .from('ratings')
  .insert({
    task_id: taskId,
    giver_id: currentUserId,
    helper_id: helperId,
    rating: 5,
    comment: 'Great work!'
  });
```

### Viewing All Ratings for a Helper
```tsx
const { data } = await supabase
  .from('ratings')
  .select('*')
  .eq('helper_id', helperId)
  .order('created_at', { ascending: false });
```

## Testing Checklist

- [ ] Run database migration successfully
- [ ] Verify `ratings` table is created
- [ ] Verify `average_rating` and `total_ratings` columns added to `profiles`
- [ ] Test TaskCompletionModal displays correctly
- [ ] Test "Clear Payment" transfers credits
- [ ] Test PaymentSuccessModal shows correct amount
- [ ] Test RatingModal submits ratings successfully
- [ ] Test ratings display in ApplicationsListModal
- [ ] Verify average_rating updates automatically when ratings change
- [ ] Test the complete flow: approval → payment → rating
- [ ] Test "Skip" rating functionality
- [ ] Verify RLS policies work correctly

## Notes

1. **Payment Flow Change**: The original ProofReviewModal handles payment immediately. With this implementation, you may want to modify it to NOT transfer credits on approval, as that's now handled by TaskCompletionModal.

2. **Task Status**: Consider adding a new task status like `'awaiting_payment'` or using `'completed'` with a check for whether payment has been sent.

3. **Notification**: Consider sending a notification to the helper when they receive a rating.

4. **Rating Edit**: Currently, ratings can be updated by the giver. If you want to prevent edits, modify the RLS policy.

5. **Multiple Ratings**: The UNIQUE constraint on `(task_id, giver_id, helper_id)` ensures one rating per task. This is intentional.

## Troubleshooting

**Issue**: Ratings not showing in ApplicationsListModal
- Ensure migration ran successfully
- Check that profiles have `average_rating` and `total_ratings` columns
- Verify the SELECT query includes these fields

**Issue**: Average rating not updating
- Check that the triggers were created successfully
- Verify RLS policies allow the trigger function to update profiles
- Test by manually inserting a rating and checking the profile

**Issue**: Payment not transferring
- Ensure user has sufficient credits
- Check RLS policies on profiles table
- Verify the credit transfer logic in TaskCompletionModal

## Future Enhancements

- Add rating history view for helpers
- Allow helpers to respond to ratings
- Implement rating badges (e.g., "Top Rated")
- Add rating filters in helper search
- Send push notifications when rated
- Display ratings on profile pages
