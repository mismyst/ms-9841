-- =====================================================
-- PAYMENT SYSTEM MIGRATION
-- =====================================================
-- This migration adds payment and escrow functionality
-- to support the Neuva task marketplace
-- =====================================================

-- =====================================================
-- 1. PAYMENTS TABLE
-- =====================================================
-- Stores all payment transactions and escrow information
-- =====================================================

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  payer_id UUID REFERENCES profiles(id) NOT NULL,
  receiver_id UUID REFERENCES profiles(id),
  
  -- Amount breakdown
  task_amount DECIMAL(10,2) NOT NULL CHECK (task_amount > 0),
  platform_fee DECIMAL(10,2) NOT NULL CHECK (platform_fee >= 0),
  total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount > 0),
  gateway_fee DECIMAL(10,2) DEFAULT 0,
  
  -- Payment status
  status TEXT NOT NULL DEFAULT 'pending',
  CONSTRAINT valid_payment_status CHECK (status IN (
    'pending',           -- Payment initiated
    'completed',         -- Payment successful
    'held_in_escrow',   -- Money held until task completion
    'released',         -- Payment released to helper
    'refunded',         -- Payment refunded to creator
    'failed'            -- Payment failed
  )),
  
  -- Gateway information
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  gateway_payment_id TEXT UNIQUE,
  gateway_order_id TEXT,
  gateway_transfer_id TEXT,
  gateway_refund_id TEXT,
  
  -- Additional details
  payment_method TEXT, -- upi, card, wallet, netbanking
  currency TEXT DEFAULT 'INR',
  
  -- Metadata
  failure_reason TEXT,
  notes JSONB,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  held_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  
  CONSTRAINT payment_amounts_match CHECK (total_amount = task_amount + platform_fee)
);

-- =====================================================
-- 2. PLATFORM EARNINGS TABLE
-- =====================================================
-- Track platform revenue from commissions
-- =====================================================

CREATE TABLE IF NOT EXISTS platform_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES payments(id) ON DELETE CASCADE NOT NULL,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
  fee_percentage DECIMAL(5,2) NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Revenue categorization (for analytics)
  category TEXT DEFAULT 'commission',
  CONSTRAINT valid_earnings_category CHECK (category IN (
    'commission',
    'premium_feature',
    'featured_task',
    'promoted_profile'
  ))
);

-- =====================================================
-- 3. REFUNDS TABLE
-- =====================================================
-- Track refund requests and processing
-- =====================================================

CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES payments(id) ON DELETE CASCADE NOT NULL,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  CONSTRAINT valid_refund_status CHECK (status IN (
    'pending',
    'processing',
    'completed',
    'failed'
  )),
  
  gateway_refund_id TEXT,
  processed_by UUID REFERENCES profiles(id),
  
  -- Timestamps
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- =====================================================
-- 4. WALLET/BALANCE TABLE (Optional - Future Use)
-- =====================================================
-- For storing user balances/credits
-- =====================================================

CREATE TABLE IF NOT EXISTS user_wallets (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  balance DECIMAL(10,2) DEFAULT 0.00 CHECK (balance >= 0),
  
  -- Track earnings and spending
  total_earned DECIMAL(10,2) DEFAULT 0.00,
  total_spent DECIMAL(10,2) DEFAULT 0.00,
  total_withdrawn DECIMAL(10,2) DEFAULT 0.00,
  
  currency TEXT DEFAULT 'INR',
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 5. WALLET TRANSACTIONS TABLE
-- =====================================================
-- Transaction history for wallets
-- =====================================================

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  payment_id UUID REFERENCES payments(id),
  
  type TEXT NOT NULL,
  CONSTRAINT valid_transaction_type CHECK (type IN (
    'credit',      -- Money added
    'debit',       -- Money deducted
    'withdrawal',  -- Money withdrawn to bank
    'refund'       -- Refund received
  )),
  
  amount DECIMAL(10,2) NOT NULL,
  balance_before DECIMAL(10,2) NOT NULL,
  balance_after DECIMAL(10,2) NOT NULL,
  
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 6. INDEXES FOR PERFORMANCE
-- =====================================================

-- Payments indexes
CREATE INDEX idx_payments_task ON payments(task_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_payer ON payments(payer_id);
CREATE INDEX idx_payments_receiver ON payments(receiver_id);
CREATE INDEX idx_payments_created ON payments(created_at DESC);
CREATE INDEX idx_payments_gateway_order ON payments(gateway_order_id);
CREATE INDEX idx_payments_gateway_payment ON payments(gateway_payment_id);

-- Earnings indexes
CREATE INDEX idx_earnings_task ON platform_earnings(task_id);
CREATE INDEX idx_earnings_payment ON platform_earnings(payment_id);
CREATE INDEX idx_earnings_date ON platform_earnings(earned_at DESC);
CREATE INDEX idx_earnings_category ON platform_earnings(category);

-- Refunds indexes
CREATE INDEX idx_refunds_payment ON refunds(payment_id);
CREATE INDEX idx_refunds_status ON refunds(status);
CREATE INDEX idx_refunds_task ON refunds(task_id);

-- Wallet indexes
CREATE INDEX idx_wallet_transactions_user ON wallet_transactions(user_id);
CREATE INDEX idx_wallet_transactions_payment ON wallet_transactions(payment_id);
CREATE INDEX idx_wallet_transactions_date ON wallet_transactions(created_at DESC);

-- =====================================================
-- 7. ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

-- Payments policies
CREATE POLICY "Users can view their own payments"
  ON payments FOR SELECT
  USING (
    auth.uid() = payer_id OR 
    auth.uid() = receiver_id
  );

CREATE POLICY "Users can create payments for their tasks"
  ON payments FOR INSERT
  WITH CHECK (auth.uid() = payer_id);

CREATE POLICY "System can update payments"
  ON payments FOR UPDATE
  USING (
    auth.uid() = payer_id OR 
    auth.uid() = receiver_id
  );

-- Platform earnings policies (admin only)
CREATE POLICY "Only service role can manage earnings"
  ON platform_earnings FOR ALL
  USING (auth.role() = 'service_role');

-- Refunds policies
CREATE POLICY "Users can view their own refunds"
  ON refunds FOR SELECT
  USING (
    payment_id IN (
      SELECT id FROM payments 
      WHERE payer_id = auth.uid() OR receiver_id = auth.uid()
    )
  );

CREATE POLICY "Users can request refunds for their payments"
  ON refunds FOR INSERT
  WITH CHECK (
    payment_id IN (
      SELECT id FROM payments WHERE payer_id = auth.uid()
    )
  );

-- Wallet policies
CREATE POLICY "Users can view their own wallet"
  ON user_wallets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own transactions"
  ON wallet_transactions FOR SELECT
  USING (auth.uid() = user_id);

-- =====================================================
-- 8. FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update payment status and move to escrow
CREATE OR REPLACE FUNCTION handle_payment_success()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status = 'pending' THEN
    -- Move to escrow
    NEW.status := 'held_in_escrow';
    NEW.held_at := NOW();
    
    -- Record platform earning
    INSERT INTO platform_earnings (payment_id, task_id, amount, fee_percentage)
    VALUES (NEW.id, NEW.task_id, NEW.platform_fee, 
            (NEW.platform_fee / NEW.task_amount * 100)::DECIMAL(5,2));
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER payment_success_trigger
  BEFORE UPDATE ON payments
  FOR EACH ROW
  WHEN (NEW.status = 'completed' AND OLD.status = 'pending')
  EXECUTE FUNCTION handle_payment_success();

-- Function to handle payment release
CREATE OR REPLACE FUNCTION release_payment_to_helper()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'released' AND OLD.status = 'held_in_escrow' THEN
    NEW.released_at := NOW();
    
    -- Update task status
    UPDATE tasks 
    SET status = 'completed', 
        completed_at = NOW()
    WHERE id = NEW.task_id;
    
    -- Update helper's wallet (if wallet system is active)
    IF EXISTS (SELECT 1 FROM user_wallets WHERE user_id = NEW.receiver_id) THEN
      UPDATE user_wallets
      SET balance = balance + NEW.task_amount,
          total_earned = total_earned + NEW.task_amount,
          last_updated = NOW()
      WHERE user_id = NEW.receiver_id;
      
      -- Record wallet transaction
      INSERT INTO wallet_transactions (
        user_id, payment_id, type, amount, 
        balance_before, balance_after, description
      )
      SELECT 
        NEW.receiver_id,
        NEW.id,
        'credit',
        NEW.task_amount,
        balance - NEW.task_amount,
        balance,
        'Payment received for task completion'
      FROM user_wallets
      WHERE user_id = NEW.receiver_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER payment_release_trigger
  BEFORE UPDATE ON payments
  FOR EACH ROW
  WHEN (NEW.status = 'released' AND OLD.status = 'held_in_escrow')
  EXECUTE FUNCTION release_payment_to_helper();

-- Function to handle refunds
CREATE OR REPLACE FUNCTION process_refund()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    -- Update payment status
    UPDATE payments
    SET status = 'refunded',
        refunded_at = NOW()
    WHERE id = NEW.payment_id;
    
    -- Update task status
    UPDATE tasks
    SET status = 'cancelled'
    WHERE id = NEW.task_id;
    
    -- Update creator's wallet if exists
    DECLARE
      v_payer_id UUID;
    BEGIN
      SELECT payer_id INTO v_payer_id 
      FROM payments 
      WHERE id = NEW.payment_id;
      
      IF EXISTS (SELECT 1 FROM user_wallets WHERE user_id = v_payer_id) THEN
        UPDATE user_wallets
        SET balance = balance + NEW.amount,
            last_updated = NOW()
        WHERE user_id = v_payer_id;
      END IF;
    END;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER refund_processed_trigger
  AFTER UPDATE ON refunds
  FOR EACH ROW
  WHEN (NEW.status = 'completed')
  EXECUTE FUNCTION process_refund();

-- Function to initialize user wallet
CREATE OR REPLACE FUNCTION initialize_user_wallet()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_wallets (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER init_wallet_trigger
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION initialize_user_wallet();

-- =====================================================
-- 9. HELPER FUNCTIONS
-- =====================================================

-- Calculate platform fee
CREATE OR REPLACE FUNCTION calculate_platform_fee(
  task_amount DECIMAL,
  fee_percentage DECIMAL DEFAULT 10.0
)
RETURNS DECIMAL AS $$
BEGIN
  RETURN ROUND((task_amount * fee_percentage / 100)::NUMERIC, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Get user payment statistics
CREATE OR REPLACE FUNCTION get_user_payment_stats(user_uuid UUID)
RETURNS TABLE (
  total_paid DECIMAL,
  total_received DECIMAL,
  total_in_escrow DECIMAL,
  payment_count INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(SUM(CASE WHEN payer_id = user_uuid THEN total_amount ELSE 0 END), 0) as total_paid,
    COALESCE(SUM(CASE WHEN receiver_id = user_uuid AND status = 'released' THEN task_amount ELSE 0 END), 0) as total_received,
    COALESCE(SUM(CASE WHEN receiver_id = user_uuid AND status = 'held_in_escrow' THEN task_amount ELSE 0 END), 0) as total_in_escrow,
    COUNT(*)::INT as payment_count
  FROM payments
  WHERE payer_id = user_uuid OR receiver_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 10. VIEWS FOR ANALYTICS
-- =====================================================

-- Daily revenue summary
CREATE OR REPLACE VIEW daily_revenue AS
SELECT 
  DATE(earned_at) as date,
  COUNT(*) as transaction_count,
  SUM(amount) as total_revenue,
  AVG(amount) as avg_commission,
  category
FROM platform_earnings
GROUP BY DATE(earned_at), category
ORDER BY date DESC;

-- User payment summary
CREATE OR REPLACE VIEW user_payment_summary AS
SELECT 
  p.id as user_id,
  p.first_name,
  p.last_name,
  COUNT(DISTINCT CASE WHEN pay.payer_id = p.id THEN pay.id END) as tasks_posted,
  COUNT(DISTINCT CASE WHEN pay.receiver_id = p.id THEN pay.id END) as tasks_completed,
  COALESCE(SUM(CASE WHEN pay.payer_id = p.id THEN pay.total_amount ELSE 0 END), 0) as total_spent,
  COALESCE(SUM(CASE WHEN pay.receiver_id = p.id AND pay.status = 'released' THEN pay.task_amount ELSE 0 END), 0) as total_earned
FROM profiles p
LEFT JOIN payments pay ON (p.id = pay.payer_id OR p.id = pay.receiver_id)
GROUP BY p.id, p.first_name, p.last_name;

-- =====================================================
-- 11. SAMPLE DATA QUERIES
-- =====================================================

-- Example: Get all payments for a task
COMMENT ON TABLE payments IS 'Query example: SELECT * FROM payments WHERE task_id = ''task-uuid'' ORDER BY created_at DESC';

-- Example: Get platform earnings for a date range  
COMMENT ON TABLE platform_earnings IS 'Query example: SELECT * FROM platform_earnings WHERE earned_at BETWEEN ''2026-01-01'' AND ''2026-01-31'' ORDER BY earned_at DESC';

-- Example: Get user wallet balance
COMMENT ON TABLE user_wallets IS 'Query example: SELECT balance, total_earned FROM user_wallets WHERE user_id = ''user-uuid''';

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON payments TO authenticated;
GRANT SELECT ON platform_earnings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON refunds TO authenticated;
GRANT SELECT, UPDATE ON user_wallets TO authenticated;
GRANT SELECT ON wallet_transactions TO authenticated;

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Payment system migration completed successfully!';
  RAISE NOTICE 'Tables created: payments, platform_earnings, refunds, user_wallets, wallet_transactions';
  RAISE NOTICE 'Functions created: calculate_platform_fee(), get_user_payment_stats()';
  RAISE NOTICE 'Views created: daily_revenue, user_payment_summary';
END $$;
