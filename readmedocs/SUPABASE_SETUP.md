# Supabase Authentication Setup

This project uses Supabase for authentication with email OTP verification.

## Setup Instructions

### 1. Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and create a new project
2. Note down your project URL and anon key

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Then update the values:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Run Database Migration

In your Supabase dashboard:

1. Go to the SQL Editor
2. Copy the contents of `supabase-migration.sql`
3. Paste and run the SQL to create the profiles table

### 4. Configure Email Authentication

In your Supabase dashboard:

1. Go to **Authentication** → **Providers**
2. Enable **Email** provider
3. Configure email templates (optional)
4. For development, you can use the default email service
5. For production, configure a custom SMTP provider

### 5. Phone Authentication (Step 4)

For phone OTP verification in Step 4:

1. Go to **Authentication** → **Providers**
2. Enable **Phone** provider
3. Choose a SMS provider (Twilio, MessageBird, Vonage, etc.)
4. Add your provider credentials

**Note:** Phone auth requires additional setup and costs. You can skip this for testing.

## Features

### Onboarding Flow

1. **Step 1**: Name collection (First name, Last name)
2. **Step 2**: College selection and email input
3. **Step 3**: Email OTP verification (6-digit code)
4. **Step 4**: Phone number and phone OTP verification (6-digit code)

### Authentication Methods

- **Email OTP**: Users receive a 6-digit code via email
- **Phone OTP**: Users receive a 6-digit code via SMS (requires SMS provider)

### Security Features

- Row Level Security (RLS) enabled on profiles table
- Users can only access their own data
- Automatic profile creation on signup
- Session management with AsyncStorage

## Database Schema

### Profiles Table

```sql
- id: uuid (references auth.users)
- first_name: text
- last_name: text
- college: text
- email: text
- phone: text
- created_at: timestamp
- updated_at: timestamp
```

## Development

```bash
# Install dependencies
npm install

# Start the development server
npm start
```

## Testing

For testing without setting up SMS:

1. You can comment out Step 4 in the LoginFlow
2. Or use Supabase's test phone numbers in development

## Production Considerations

1. **Email Provider**: Set up a custom SMTP provider (SendGrid, AWS SES, etc.)
2. **SMS Provider**: Configure Twilio or another SMS service
3. **Rate Limiting**: Enable rate limiting in Supabase dashboard
4. **Email Templates**: Customize OTP email templates
5. **Domain Configuration**: Add your domain to allowed redirects
