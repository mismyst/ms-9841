# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase (Essential)

#### Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click "New Project"
3. Note your **Project URL** and **anon/public key**

#### Configure Environment Variables
```bash
cp .env.example .env
```

Edit `.env` and add your Supabase credentials:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

#### Create Database Tables
1. In Supabase dashboard, go to **SQL Editor**
2. Copy all content from `supabase-migration.sql`
3. Paste and click **Run**

#### Enable Email Authentication
1. In Supabase dashboard, go to **Authentication** → **Providers**
2. Enable **Email** provider
3. Save changes

### 3. Run the App

```bash
npm start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator  
- Scan QR code with Expo Go app on your phone

## 📱 Testing the Flow

### Step 1: Name Input
- Enter first and last name
- Click "Continue"

### Step 2: College & Email
- Search and select a college
- Enter your email address
- Click "Send code"

### Step 3: Email Verification
- Check your email for the 6-digit OTP code
- Enter the code
- Click "Verify Code"

### Step 4: Phone Verification (Optional*)
- Enter phone number
- Click "Send code"
- Enter SMS OTP
- Click "Verify Code"

*\*Note: Phone verification requires SMS provider setup (see below)*

## 🔧 Optional: SMS Provider Setup

Phone OTP requires additional setup:

1. In Supabase dashboard: **Authentication** → **Providers**
2. Enable **Phone** provider
3. Choose SMS service (Twilio, MessageBird, etc.)
4. Add provider credentials

**For Testing Without SMS:**
You can temporarily skip Step 4 by modifying [LoginFlow.tsx](components/LoginFlow.tsx#L80) to call `onLoginSuccess()` after Step 3.

## 🎨 UI Overview

The app matches the provided designs with:
- Lime green (#CFF56A) backgrounds
- Black buttons and primary text
- White input fields
- 6-digit OTP inputs with countdown timers
- Smooth step-by-step progression

## 📚 Next Steps

- Read [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for detailed Supabase configuration
- Customize college list in [Step2.tsx](components/onboarding/Step2.tsx#L17)
- Modify email templates in Supabase dashboard
- Set up production SMS provider for phone verification

## ❓ Troubleshooting

### Email not received
- Check spam folder
- Verify email provider in Supabase (dev mode uses Supabase email)
- For production, configure custom SMTP

### OTP verification fails
- Ensure you're entering the code within the time limit
- Check Supabase logs in dashboard for errors
- Verify environment variables are loaded correctly

### Phone verification not working
- Ensure SMS provider is configured in Supabase
- Check provider credentials
- For testing, you can skip this step (see above)

## 🛠️ Development Tips

- Use iOS Simulator for best dev experience
- Hot reload works for most changes
- Check Supabase logs for authentication issues
- Use Expo Go app for testing on real devices

## 📞 Support

For issues:
1. Check [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)
2. Review Supabase [documentation](https://supabase.com/docs)
3. Check Expo [documentation](https://docs.expo.dev)
