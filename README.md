# Suburn - Student Task Management App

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

## 🔒 Security

- Row Level Security (RLS) enabled on all tables
- Users can only access their own data
- Secure session storage with AsyncStorage
- OTP verification for email and phone



## 🧪 Testing

For testing without SMS provider:
- You can skip Step 4 by calling `onNext` directly
- Use Supabase test phone numbers in development

## 📝 License

See [LICENSE](./LICENSE) file for details.
