# 🚀 Payment Integration Quick Start

**Estimated time: 30-45 minutes**

Follow this checklist to set up payments for the Neuva platform.

## ✅ Pre-Flight Checklist

Before you begin, ensure you have:

- [ ] Active Supabase project
- [ ] React Native/Expo app running
- [ ] Indian business entity details (PAN, bank account)
- [ ] Test device or emulator

---

## 📝 Step-by-Step Setup

### 1️⃣ Razorpay Account Setup (10 mins)

**Go to:** https://razorpay.com/

- [ ] Sign up with email
- [ ] Complete business KYC
  - Upload PAN card
  - Add bank account details
  - Business address
- [ ] Activate test mode
- [ ] Copy test API keys from Dashboard → Settings → API Keys

**Save these:**
```
Key ID: rzp_test_xxxxxxxxxxxxx
Key Secret: your_secret_here
```

---

### 2️⃣ Database Setup (5 mins)

- [ ] Open Supabase dashboard
- [ ] Go to SQL Editor
- [ ] Create new query
- [ ] Copy contents from `payment-system-migration.sql`
- [ ] Run the migration
- [ ] Verify tables created:
  - `payments`
  - `platform_earnings`
  - `refunds`
  - `user_wallets`
  - `wallet_transactions`

**Quick verification query:**
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('payments', 'platform_earnings', 'refunds', 'user_wallets', 'wallet_transactions');
```

---

### 3️⃣ Environment Variables (3 mins)

Update your `.env` file:

```env
# Razorpay Test Keys
EXPO_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_here

# Platform Settings
PLATFORM_FEE_PERCENTAGE=10
PLATFORM_FIXED_FEE=0

# Existing Supabase config
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

**Don't forget:**
- [ ] Add `.env` to `.gitignore`
- [ ] Never commit secrets to git
- [ ] Create `.env.example` template for team

---

### 4️⃣ Install Dependencies (2 mins)

```bash
# Install Razorpay packages
npm install razorpay react-native-razorpay

# Install dev dependencies
npm install --save-dev @types/razorpay

# Install Expo dependencies
npx expo install expo-web-browser
```

**Verify installation:**
```bash
npm list razorpay react-native-razorpay
```

---

### 5️⃣ Create Supabase Edge Function (10 mins)

**Initialize Supabase CLI (if not done):**
```bash
npm install -g supabase
supabase login
supabase link --project-ref your-project-ref
```

**Create payment functions:**
```bash
supabase functions new create-payment-order
supabase functions new verify-payment
supabase functions new release-payment
```

**Copy the function code from `PAYMENT_INTEGRATION_GUIDE.md`**

- [ ] Copy `create-payment-order` function
- [ ] Copy `verify-payment` function
- [ ] Copy `release-payment` function

**Deploy functions:**
```bash
supabase functions deploy create-payment-order
supabase functions deploy verify-payment
supabase functions deploy release-payment
```

**Set environment secrets:**
```bash
supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
supabase secrets set RAZORPAY_KEY_SECRET=your_secret_here
supabase secrets set PLATFORM_FEE_PERCENTAGE=10
```

---

### 6️⃣ Add Payment Components (5 mins)

**Create files:**

- [ ] `lib/payment.ts` - Payment service
- [ ] `components/PaymentModal.tsx` - Payment UI

**Copy code from:** `PAYMENT_INTEGRATION_GUIDE.md` → Implementation Plan → Step 2 & 3

**Quick check:**
```bash
ls -la lib/payment.ts
ls -la components/PaymentModal.tsx
```

---

### 7️⃣ Configure Webhook (5 mins)

**In Razorpay Dashboard:**

1. Go to Settings → Webhooks
2. Create webhook
3. URL: `https://your-project.supabase.co/functions/v1/payment-webhook`
4. Secret: Generate and save
5. Select events:
   - [x] payment.captured
   - [x] payment.failed
   - [x] transfer.processed
   - [x] refund.processed

**Add webhook secret to Supabase:**
```bash
supabase secrets set RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

---

### 8️⃣ Update PostTaskScreen (3 mins)

**File:** `components/screens/PostTaskScreen.tsx`

- [ ] Import `PaymentModal`
- [ ] Add state for payment modal
- [ ] Trigger payment after task creation
- [ ] Handle payment success/failure

**Test checklist:**
- [ ] Can create task
- [ ] Payment modal appears
- [ ] Can open Razorpay checkout
- [ ] (Don't complete payment yet)

---

### 9️⃣ Test Payment Flow (5-10 mins)

**Use test cards:**

**Success:**
```
Card: 4111 1111 1111 1111
CVV: 123
Expiry: 12/25
```

**Test UPI:**
```
UPI ID: success@razorpay
```

**Test scenarios:**

- [ ] Successful card payment
- [ ] Successful UPI payment
- [ ] Failed payment (use card: 4000 0000 0000 0002)
- [ ] Cancel payment
- [ ] Check database for payment record

**Verification queries:**
```sql
-- Check latest payment
SELECT * FROM payments ORDER BY created_at DESC LIMIT 1;

-- Check platform earnings
SELECT * FROM platform_earnings ORDER BY earned_at DESC LIMIT 1;
```

---

### 🔟 Test Complete Flow (10 mins)

**End-to-end test:**

1. Create a new task (₹500)
2. Pay with test card (total: ₹550 with 10% fee)
3. Verify payment status = 'held_in_escrow'
4. Accept task application
5. Mark task as completed
6. Approve proof of completion
7. Release payment
8. Verify receiver gets ₹500
9. Verify platform earns ₹50

**Database verification:**
```sql
-- Check payment released
SELECT 
  p.id,
  p.status,
  p.task_amount,
  p.platform_fee,
  p.released_at,
  pe.amount as platform_earned
FROM payments p
LEFT JOIN platform_earnings pe ON p.id = pe.payment_id
WHERE p.task_id = 'your-task-id';
```

---

## 🎯 Success Criteria

Your payment integration is ready when:

✅ **Payment Collection**
- [ ] Can create payment order
- [ ] Razorpay checkout opens
- [ ] Payment succeeds with test card
- [ ] Payment fails with failed card
- [ ] Payment cancellation works

✅ **Escrow Management**
- [ ] Money held after payment
- [ ] Status = 'held_in_escrow'
- [ ] Can't withdraw until task completion

✅ **Payment Release**
- [ ] Can release after task completion
- [ ] Helper receives correct amount
- [ ] Platform fee recorded
- [ ] Status updates correctly

✅ **Error Handling**
- [ ] Failed payments show error
- [ ] Retries work
- [ ] Database stays consistent

✅ **Security**
- [ ] API secrets not in frontend code
- [ ] Webhooks verify signature
- [ ] RLS policies active
- [ ] HTTPS only

---

## 🚨 Troubleshooting

### Payment Not Creating
```bash
# Check edge function logs
supabase functions logs create-payment-order

# Check environment secrets
supabase secrets list
```

### Razorpay Not Opening
```bash
# Verify package installation
npm list react-native-razorpay

# Clear cache
npx expo start -c
```

### Database Errors
```sql
-- Check RLS policies
SELECT * FROM pg_policies WHERE tablename = 'payments';

-- Verify user permissions
SELECT * FROM information_schema.role_table_grants 
WHERE table_name = 'payments';
```

### Webhook Not Working
1. Check URL is correct
2. Verify webhook secret matches
3. Check edge function logs
4. Test with Razorpay's test webhook tool

---

## 📊 Monitoring Dashboard

**Create a simple admin query to monitor payments:**

```sql
-- Today's revenue
SELECT 
  COUNT(*) as transactions,
  SUM(platform_fee) as revenue
FROM payments
WHERE DATE(created_at) = CURRENT_DATE
AND status IN ('released', 'held_in_escrow');

-- Pending releases
SELECT 
  COUNT(*) as pending_releases,
  SUM(task_amount) as pending_amount
FROM payments
WHERE status = 'held_in_escrow';

-- This month's statistics
SELECT 
  COUNT(*) as total_tasks,
  SUM(task_amount) as tasks_value,
  SUM(platform_fee) as platform_revenue,
  AVG(platform_fee) as avg_commission
FROM payments
WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE)
AND status != 'failed';
```

---

## 🎓 Next Steps

After completing basic setup:

### Phase 2 (Optional)
- [ ] Add wallet system for helpers
- [ ] Implement bulk payouts
- [ ] Add payment retry logic
- [ ] Build admin dashboard

### Phase 3 (Future)
- [ ] Switch to live mode
- [ ] Complete KYC verification
- [ ] Set up merchant agreements
- [ ] Add premium features billing

---

## 📚 Resources

- [Full Guide](PAYMENT_INTEGRATION_GUIDE.md)
- [Razorpay Docs](https://razorpay.com/docs/)
- [Supabase Functions](https://supabase.com/docs/guides/functions)
- [React Native Razorpay](https://github.com/razorpay/react-native-razorpay)

---

## ✨ You're Ready!

Once all checkboxes are complete, your payment system is ready for testing!

**Remember:**
- Always test thoroughly before going live
- Monitor transactions daily
- Keep backups of payment data
- Have a support system ready

**Questions?** Refer to the detailed [PAYMENT_INTEGRATION_GUIDE.md](PAYMENT_INTEGRATION_GUIDE.md)
