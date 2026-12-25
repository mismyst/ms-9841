# Payment Integration Guide

Complete guide for integrating payment systems into the Neuva task marketplace platform.

## 📋 Table of Contents

1. [Overview](#overview)
2. [Revenue Model](#revenue-model)
3. [Payment Gateway Options](#payment-gateway-options)
4. [Architecture](#architecture)
5. [Setup Instructions](#setup-instructions)
6. [Implementation Plan](#implementation-plan)
7. [Testing](#testing)
8. [Security Considerations](#security-considerations)
9. [Legal & Compliance](#legal--compliance)

---

## Overview

The Neuva platform facilitates payments between students for task completion. The payment system handles:

- **Task Posting**: Students deposit task budget + platform fee
- **Escrow**: Funds held securely until task completion
- **Release**: Payment transferred to helper after task approval
- **Refunds**: Money returned if task is cancelled or disputed

---

## Revenue Model

### Commission Structure

The platform generates revenue through a commission-based model:

#### Option 1: Fixed Percentage (Recommended for MVP)
```
Platform Fee: 10-15% of task budget

Example:
- Task Budget: ₹500
- Platform Fee: ₹50 (10%)
- Total Charged to Task Creator: ₹550
- Helper Receives: ₹500
- Platform Earns: ₹50
```

#### Option 2: Tiered Commission
```
₹0 - ₹500:      15%
₹501 - ₹2000:   12%
₹2001+:         10%
```

#### Option 3: Dual Commission (Stripe Model)
```
Fixed Fee + Percentage:
- Platform Fee: ₹10 + 8% of task budget

Example:
- Task Budget: ₹500
- Platform Fee: ₹10 + ₹40 (8%) = ₹50
- Total Charged: ₹550
```

### Revenue Projections

**Monthly Active Users: 1000 students**
```
Assumptions:
- Average tasks posted per user: 2 tasks/month
- Average task value: ₹400
- Platform fee: 10%

Calculation:
1000 users × 2 tasks × ₹400 × 10% = ₹80,000/month
Annual Revenue: ₹9,60,000
```

**Growth Scenario (6 months)**
```
Month 1: 100 users    → ₹8,000
Month 2: 250 users    → ₹20,000
Month 3: 500 users    → ₹40,000
Month 4: 1000 users   → ₹80,000
Month 5: 2000 users   → ₹1,60,000
Month 6: 3500 users   → ₹2,80,000
```

### Additional Revenue Streams (Future)

1. **Premium Features** (₹299/month)
   - Priority task listing
   - Advanced analytics
   - Verified badge
   - Higher application limits

2. **Featured Tasks** (₹50-100 per task)
   - Top placement in listings
   - Highlighted cards
   - Push notifications to nearby helpers

3. **Promoted Profiles** (₹199/month for helpers)
   - Profile boost in search
   - Featured on campus page
   - Higher visibility

---

## Payment Gateway Options

### Recommended: Razorpay (India-focused)

**Pros:**
- ✅ Best for Indian market
- ✅ Lower fees (2% + ₹0)
- ✅ UPI, Cards, Wallets, NetBanking
- ✅ Built-in compliance (PCI DSS)
- ✅ Fast settlement (T+1)
- ✅ Excellent documentation

**Cons:**
- ❌ India-only operations
- ❌ Limited international support

**Pricing:**
```
Transaction Fee: 2% + ₹0 (no fixed fee)
Example: ₹500 transaction = ₹10 fee

Settlement: T+1 days (next business day)
```

### Alternative: Stripe (Global)

**Pros:**
- ✅ Global coverage
- ✅ Excellent developer experience
- ✅ Strong fraud protection
- ✅ Detailed analytics

**Cons:**
- ❌ Higher fees for Indian cards (2.9% + ₹3)
- ❌ International cards: 3.4% + ₹3
- ❌ T+7 settlement for India

**Pricing:**
```
Domestic Cards: 2.9% + ₹3
International: 3.4% + ₹3
UPI: 2% (limited availability in India)
```

### Alternative: PayU (India)

**Pros:**
- ✅ Good for India
- ✅ Multiple payment methods
- ✅ Competitive pricing

**Cons:**
- ❌ Higher fees than Razorpay (2-3%)
- ❌ More complex setup

---

## Architecture

### Payment Flow Diagram

```
┌─────────────┐
│ Task Creator│
│ Posts Task  │
└──────┬──────┘
       │
       │ 1. Pay ₹550 (₹500 + ₹50 fee)
       ↓
┌─────────────────────┐
│   Razorpay/Stripe   │
│   Payment Gateway   │
└──────┬──────────────┘
       │
       │ 2. Payment Success
       ↓
┌──────────────────────┐
│   Supabase          │
│   Escrow Table      │
│   (Money Held)      │
└──────┬───────────────┘
       │
       │ 3. Task Assigned
       │
       ↓
┌──────────────┐
│   Helper     │
│ Completes    │
│   Task       │
└──────┬───────┘
       │
       │ 4. Submit Proof
       ↓
┌──────────────────┐
│ Creator Reviews  │
│   & Approves     │
└──────┬───────────┘
       │
       │ 5. Trigger Payout
       ↓
┌────────────────────────┐
│ Transfer to Helper     │
│ ₹500 → Helper Account  │
│ ₹50  → Platform        │
└────────────────────────┘
```

### Database Schema

```sql
-- Payments/Escrow Table
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES tasks(id) NOT NULL,
  payer_id UUID REFERENCES profiles(id) NOT NULL,
  receiver_id UUID REFERENCES profiles(id),
  
  -- Amounts
  task_amount DECIMAL(10,2) NOT NULL,
  platform_fee DECIMAL(10,2) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  gateway_fee DECIMAL(10,2),
  
  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending', 
  -- pending, completed, held_in_escrow, released, refunded, failed
  
  -- Payment gateway details
  gateway TEXT NOT NULL, -- razorpay, stripe
  gateway_payment_id TEXT UNIQUE,
  gateway_order_id TEXT,
  gateway_transfer_id TEXT,
  
  -- Metadata
  payment_method TEXT, -- upi, card, wallet, netbanking
  currency TEXT DEFAULT 'INR',
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  
  CONSTRAINT valid_status CHECK (status IN (
    'pending', 'completed', 'held_in_escrow', 
    'released', 'refunded', 'failed'
  ))
);

-- Platform earnings tracking
CREATE TABLE platform_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES payments(id) NOT NULL,
  task_id UUID REFERENCES tasks(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_payments_task ON payments(task_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_payer ON payments(payer_id);
CREATE INDEX idx_payments_receiver ON payments(receiver_id);

-- RLS Policies
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payments"
  ON payments FOR SELECT
  USING (auth.uid() = payer_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create payments for their tasks"
  ON payments FOR INSERT
  WITH CHECK (auth.uid() = payer_id);
```

---

## Setup Instructions

### Phase 1: Razorpay Setup (Recommended)

#### 1. Create Razorpay Account

```bash
# Go to https://razorpay.com/
# Sign up with business details
# Complete KYC verification
```

#### 2. Get API Credentials

```bash
# Dashboard → Settings → API Keys
# Copy:
# - Key ID (starts with rzp_test_ or rzp_live_)
# - Key Secret

# Add to .env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_key_here
```

#### 3. Install Dependencies

```bash
npm install razorpay
npm install @types/razorpay --save-dev

# For mobile
npm install react-native-razorpay
npx expo install expo-web-browser
```

#### 4. Configure Webhook

```bash
# Dashboard → Settings → Webhooks
# Add webhook URL: https://your-domain.com/api/webhooks/razorpay

# Events to subscribe:
# - payment.captured
# - payment.failed
# - transfer.processed
# - refund.processed
```

#### 5. Update Environment Variables

```env
# .env file
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_key_here
RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx

# Platform commission
PLATFORM_FEE_PERCENTAGE=10
PLATFORM_FIXED_FEE=0

# Supabase (existing)
SUPABASE_URL=your-supabase-url
SUPABASE_ANON_KEY=your-anon-key
```

---

## Implementation Plan

### Step 1: Backend Setup (Supabase Edge Functions)

Create a Supabase Edge Function for payment handling:

```bash
# Create edge function
npx supabase functions new create-payment-order
```

**File: `supabase/functions/create-payment-order/index.ts`**

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import Razorpay from 'npm:razorpay@2.9.2'

const razorpay = new Razorpay({
  key_id: Deno.env.get('RAZORPAY_KEY_ID')!,
  key_secret: Deno.env.get('RAZORPAY_KEY_SECRET')!,
})

serve(async (req) => {
  try {
    const { taskId, amount, currency = 'INR' } = await req.json()
    
    // Calculate platform fee
    const platformFeePercentage = parseFloat(Deno.env.get('PLATFORM_FEE_PERCENTAGE') || '10')
    const taskAmount = parseFloat(amount)
    const platformFee = (taskAmount * platformFeePercentage) / 100
    const totalAmount = taskAmount + platformFee

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100), // Convert to paise
      currency,
      receipt: `task_${taskId}`,
      notes: {
        task_id: taskId,
        task_amount: taskAmount,
        platform_fee: platformFee,
      },
    })

    return new Response(
      JSON.stringify({
        orderId: order.id,
        amount: totalAmount,
        taskAmount,
        platformFee,
        currency,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

### Step 2: Create Payment Service

**File: `lib/payment.ts`**

```typescript
import { supabase } from './supabase'

export interface PaymentIntent {
  taskId: string
  amount: number
  currency?: string
}

export interface PaymentResult {
  success: boolean
  paymentId?: string
  error?: string
}

export class PaymentService {
  /**
   * Create a payment order for a task
   */
  static async createPaymentOrder(
    taskId: string,
    amount: number
  ): Promise<{ orderId: string; amount: number; platformFee: number }> {
    const { data, error } = await supabase.functions.invoke('create-payment-order', {
      body: { taskId, amount, currency: 'INR' },
    })

    if (error) throw new Error(error.message)
    return data
  }

  /**
   * Verify payment and update database
   */
  static async verifyPayment(
    paymentId: string,
    orderId: string,
    signature: string,
    taskId: string
  ): Promise<PaymentResult> {
    try {
      // Verify signature via backend
      const { data, error } = await supabase.functions.invoke('verify-payment', {
        body: { paymentId, orderId, signature, taskId },
      })

      if (error) throw new Error(error.message)

      return { success: true, paymentId: data.paymentId }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * Release payment to helper after task completion
   */
  static async releasePayment(paymentId: string): Promise<PaymentResult> {
    try {
      const { data, error } = await supabase.functions.invoke('release-payment', {
        body: { paymentId },
      })

      if (error) throw new Error(error.message)

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * Calculate platform fee
   */
  static calculateFee(amount: number, percentage: number = 10): number {
    return (amount * percentage) / 100
  }

  /**
   * Get total amount including platform fee
   */
  static getTotalAmount(taskAmount: number, feePercentage: number = 10): number {
    const fee = this.calculateFee(taskAmount, feePercentage)
    return taskAmount + fee
  }
}
```

### Step 3: React Native Payment Component

**File: `components/PaymentModal.tsx`**

```typescript
import React, { useState } from 'react'
import { View, Text, StyleSheet, Pressable, Modal, ActivityIndicator } from 'react-native'
import RazorpayCheckout from 'react-native-razorpay'
import { PaymentService } from '../lib/payment'
import { supabase } from '../lib/supabase'

interface PaymentModalProps {
  visible: boolean
  taskId: string
  taskTitle: string
  taskAmount: number
  onSuccess: () => void
  onCancel: () => void
}

export default function PaymentModal({
  visible,
  taskId,
  taskTitle,
  taskAmount,
  onSuccess,
  onCancel,
}: PaymentModalProps) {
  const [loading, setLoading] = useState(false)
  const platformFee = PaymentService.calculateFee(taskAmount)
  const totalAmount = taskAmount + platformFee

  const handlePayment = async () => {
    setLoading(true)
    try {
      // Step 1: Create order on backend
      const { orderId, amount } = await PaymentService.createPaymentOrder(taskId, taskAmount)

      // Step 2: Get user details
      const { data: userData } = await supabase.auth.getUser()
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, email, phone')
        .eq('id', userData.user?.id)
        .single()

      // Step 3: Open Razorpay checkout
      const options = {
        description: taskTitle,
        image: 'https://your-logo-url.com/logo.png',
        currency: 'INR',
        key: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID,
        amount: Math.round(amount * 100), // Convert to paise
        order_id: orderId,
        name: 'Neuva',
        prefill: {
          email: profile?.email || '',
          contact: profile?.phone || '',
          name: `${profile?.first_name} ${profile?.last_name}`,
        },
        theme: { color: '#CFF56A' },
      }

      const data = await RazorpayCheckout.open(options)

      // Step 4: Verify payment
      const result = await PaymentService.verifyPayment(
        data.razorpay_payment_id,
        data.razorpay_order_id,
        data.razorpay_signature,
        taskId
      )

      if (result.success) {
        onSuccess()
      } else {
        alert('Payment verification failed. Please contact support.')
      }
    } catch (error: any) {
      console.error('Payment error:', error)
      if (error.code !== RazorpayCheckout.PAYMENT_CANCELLED) {
        alert('Payment failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>Payment Summary</Text>
          
          <View style={styles.row}>
            <Text style={styles.label}>Task Budget</Text>
            <Text style={styles.value}>₹{taskAmount}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.label}>Platform Fee (10%)</Text>
            <Text style={styles.value}>₹{platformFee}</Text>
          </View>
          
          <View style={[styles.row, styles.total]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₹{totalAmount}</Text>
          </View>

          <Text style={styles.note}>
            Money will be held in escrow until task completion
          </Text>

          <View style={styles.buttons}>
            <Pressable 
              style={[styles.button, styles.cancelButton]} 
              onPress={onCancel}
              disabled={loading}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            
            <Pressable 
              style={[styles.button, styles.payButton]} 
              onPress={handlePayment}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.payText}>Pay ₹{totalAmount}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    color: '#666',
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
  },
  total: {
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: 12,
    marginTop: 12,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  note: {
    fontSize: 12,
    color: '#666',
    marginTop: 12,
    marginBottom: 24,
    fontStyle: 'italic',
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  payButton: {
    backgroundColor: '#2D2D2D',
  },
  payText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
})
```

### Step 4: Update PostTaskScreen

Add payment modal trigger when posting a task:

```typescript
// In PostTaskScreen.tsx
import PaymentModal from './PaymentModal'

const [showPaymentModal, setShowPaymentModal] = useState(false)
const [createdTaskId, setCreatedTaskId] = useState<string | null>(null)

const handlePostTask = async () => {
  // Create task first
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      title,
      description,
      budget,
      location,
      user_id: userId,
    })
    .select()
    .single()

  if (error) {
    alert('Failed to create task')
    return
  }

  // Show payment modal
  setCreatedTaskId(data.id)
  setShowPaymentModal(true)
}

// In render
<PaymentModal
  visible={showPaymentModal}
  taskId={createdTaskId}
  taskTitle={title}
  taskAmount={budget}
  onSuccess={() => {
    setShowPaymentModal(false)
    navigation.goBack()
    showToast('Task posted and payment secured!')
  }}
  onCancel={() => {
    setShowPaymentModal(false)
    // Optionally delete the task
  }}
/>
```

---

## Testing

### Test Mode Setup

1. **Use Test API Keys**
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_test_secret
```

2. **Test Cards** (Razorpay)
```
Success: 4111 1111 1111 1111
Failure: 4012 0010 3714 1112
CVV: Any 3 digits
Expiry: Any future date
```

3. **Test UPI IDs**
```
Success: success@razorpay
Failure: failure@razorpay
```

### Testing Checklist

- [ ] Create payment order
- [ ] Complete successful payment
- [ ] Test payment failure
- [ ] Test payment cancellation
- [ ] Verify escrow holding
- [ ] Test payment release after completion
- [ ] Test refund on task cancellation
- [ ] Verify webhook handling
- [ ] Test concurrent payments
- [ ] Check transaction atomicity

---

## Security Considerations

### 1. Never Expose Secrets

```typescript
// ❌ WRONG - Never in frontend
const razorpay = new Razorpay({
  key_id: 'rzp_test_xxx',
  key_secret: 'your_secret', // NEVER DO THIS
})

// ✅ CORRECT - Use Edge Functions
const { data } = await supabase.functions.invoke('create-order')
```

### 2. Verify Webhooks

```typescript
import crypto from 'crypto'

function verifyWebhookSignature(payload: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET!
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex')
  
  return expectedSignature === signature
}
```

### 3. Validate Payments Server-Side

Never trust client-only verification. Always verify on backend.

### 4. Use HTTPS Only

All payment endpoints must use HTTPS in production.

### 5. Implement Rate Limiting

```typescript
// Prevent abuse
const rateLimit = {
  maxRequests: 5,
  windowMs: 60000, // 1 minute
}
```

---

## Legal & Compliance

### Required for India

1. **GST Registration** (if turnover > ₹20 lakhs)
2. **PAN Card** for business
3. **Business Bank Account**
4. **Terms of Service** including:
   - Refund policy
   - Escrow terms
   - Platform fee disclosure
   - Dispute resolution

### Privacy & Data

- PCI DSS compliance (handled by Razorpay)
- Data encryption at rest and in transit
- User consent for payment processing
- Clear privacy policy

### User Protection

```
Refund Policy:
- Full refund if task cancelled before assignment
- Partial refund based on dispute resolution
- Platform fee non-refundable after task start
```

---

## Deployment

### Production Checklist

- [ ] Switch to live API keys
- [ ] Update webhook URLs
- [ ] Enable production mode in Razorpay dashboard
- [ ] Complete KYC verification
- [ ] Add SSL certificate
- [ ] Set up monitoring (Sentry, LogRocket)
- [ ] Configure email notifications
- [ ] Set up backup payment gateway
- [ ] Document incident response plan
- [ ] Configure automatic reconciliation

### Environment Variables (Production)

```env
# Production Razorpay
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_live_secret
RAZORPAY_WEBHOOK_SECRET=whsec_live_xxxxx

# Platform Settings
PLATFORM_FEE_PERCENTAGE=10
PLATFORM_FIXED_FEE=0

# Supabase Production
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_production_anon_key
```

---

## Support & Resources

### Documentation
- [Razorpay Docs](https://razorpay.com/docs/)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [React Native Razorpay](https://github.com/razorpay/react-native-razorpay)

### Contact
- Razorpay Support: support@razorpay.com
- Emergency: 24/7 support for production issues

---

## Conclusion

This guide provides a complete roadmap for integrating payments into Neuva. Start with test mode, thoroughly test all scenarios, and gradually move to production once you're confident in the implementation.

**Estimated Implementation Time: 2-3 weeks**

- Week 1: Backend setup + database schema
- Week 2: Mobile integration + testing
- Week 3: Security audit + production deployment
