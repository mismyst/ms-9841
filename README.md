# Couchpotato - Student Task Management App

A React Native app built with Expo featuring Supabase authentication with email OTP verification.

## 🚀 Features

- **Multi-step Onboarding Flow**
  - Step 1: Name collection
  - Step 2: College selection and email input
  - Step 3: Email OTP verification
  - Step 4: Phone number and SMS OTP verification
  
- **Supabase Authentication**
  - Email OTP verification
  - Secure session management
  - User profile storage

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- Supabase account

## 🛠️ Installation

### 1. Clone and Install

```bash
git clone <your-repo>
cd ms-98341
npm install
```

### 2. Configure Supabase

Follow the detailed instructions in [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)

Quick setup:
1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Copy `.env.example` to `.env`
3. Add your Supabase URL and anon key
4. Run the SQL migration in Supabase dashboard

### 3. Run the App

```bash
npm start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app

## 🐳 Docker (Optional)

```bash
docker compose up --build
```

## 📁 Project Structure

```
app/
  ├── index.tsx              # Main app entry
  └── (public)/
components/
  ├── LoginFlow.tsx          # Main authentication orchestrator
  ├── OTPInput.tsx          # Reusable OTP input component
  ├── TaskListing.tsx       # Main app screen
  └── onboarding/
      ├── Step1.tsx         # Name collection
      ├── Step2.tsx         # College & email
      ├── Step3.tsx         # Email OTP verification
      └── Step4.tsx         # Phone OTP verification
lib/
  └── supabase.ts           # Supabase client configuration
```

## 🎨 UI/UX

The app features a clean, modern interface with:
- Lime green (#CFF56A) background
- Black (#000) primary buttons and text
- White input fields
- Smooth step transitions
- Progress indicators

## 🔒 Security

- Row Level Security (RLS) enabled on all tables
- Users can only access their own data
- Secure session storage with AsyncStorage
- OTP verification for email and phone

## 📱 Screens

### Onboarding Flow
1. **Splash Screen** - Welcome screen with branding
2. **Step 1** - First and last name input
3. **Step 2** - College selection and email input
4. **Step 3** - Email OTP verification (6 digits)
5. **Step 4** - Phone number and SMS OTP verification (6 digits)
6. **Main App** - Task listing screen

## 🧪 Testing

For testing without SMS provider:
- You can skip Step 4 by calling `onNext` directly
- Use Supabase test phone numbers in development

## 📝 License

See [LICENSE](./LICENSE) file for details.
