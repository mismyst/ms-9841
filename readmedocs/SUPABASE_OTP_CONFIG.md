# Configure Supabase for OTP Codes (Not Magic Links)

## Problem
By default, Supabase sends magic links in emails instead of OTP codes.

## Solution

### Step 1: Update Supabase Dashboard Settings

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Email Templates**
3. Select **Magic Link** template
4. Look for the section that says "Confirm your signup" or "Magic Link"

### Step 2: Disable Magic Link in Email Templates

In your Supabase dashboard:

1. Go to **Authentication** → **Providers** → **Email**
2. Ensure **"Enable Email OTP"** is checked
3. **IMPORTANT**: Uncheck **"Enable Confirm email"** if you only want OTP codes

### Step 3: Configure Email Template for OTP

1. Go to **Authentication** → **Email Templates**
2. Select **"Magic Link"** template
3. Replace the template with one that shows the OTP code:

```html
<h2>Your verification code</h2>
<p>Use this code to verify your email:</p>
<h1 style="font-size: 48px; font-weight: bold;">{{ .Token }}</h1>
<p>This code expires in 60 minutes.</p>
<p>If you didn't request this code, you can safely ignore this email.</p>
```

### Step 4: Alternative - Use Custom SMTP

For better control, configure a custom SMTP provider:

1. Go to **Project Settings** → **Authentication**
2. Scroll to **SMTP Settings**
3. Configure your SMTP provider (Gmail, SendGrid, AWS SES, etc.)
4. Customize email templates with `{{ .Token }}` variable

### Step 5: Verify Configuration

Test by:
1. Run your app
2. Enter email in Step 2
3. Check email - you should see a 6-digit code
4. Enter the code in Step 3

## Email Template Variables

When creating custom templates, use:
- `{{ .Token }}` - The 6-digit OTP code
- `{{ .SiteURL }}` - Your site URL
- `{{ .Email }}` - User's email address

## Example Full Email Template

```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Verify your email - Couchpotato</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #000;">Couchpotato</h1>
        
        <h2>Verify your email address</h2>
        
        <p>Thanks for signing up! Use this code to verify your email:</p>
        
        <div style="background-color: #CFF56A; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <h1 style="font-size: 48px; margin: 0; letter-spacing: 8px; color: #000;">{{ .Token }}</h1>
        </div>
        
        <p>This code will expire in <strong>60 minutes</strong>.</p>
        
        <p style="color: #666; font-size: 14px;">
            If you didn't request this code, you can safely ignore this email.
        </p>
    </div>
</body>
</html>
```

## Troubleshooting

### Still receiving magic links?
- Clear browser cache and Supabase project cache
- Wait 5 minutes after changing settings
- Check **Authentication** → **URL Configuration** → Remove any redirect URLs

### Code not working?
- Ensure code is entered within 60 minutes
- Check Supabase logs: **Authentication** → **Users** → View logs
- Verify email provider is working in **Project Settings** → **Authentication**

## Quick Fix (Development Only)

For immediate testing, you can check the Supabase logs:

1. Go to **Authentication** → **Users**
2. Click on the user
3. View authentication logs - OTP codes are shown there
4. Use that code for testing

## Production Recommendation

For production:
1. Use custom SMTP provider (SendGrid, AWS SES)
2. Customize email templates with your branding
3. Set proper email verification limits
4. Enable rate limiting in Supabase
