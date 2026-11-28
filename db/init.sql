CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(255) PRIMARY KEY,
  stripe_customer_id VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  base_price DECIMAL(10, 2) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

INSERT INTO users (id, stripe_customer_id) VALUES
  ('user-expired-001', 'cus_expired_001'),
  ('user-active-002', 'cus_active_002')
ON CONFLICT (id) DO NOTHING;

INSERT INTO subscriptions (id, user_id, base_price, expires_at) VALUES
  ('sub-001', 'user-expired-001', 100.00, '2024-06-15T00:00:00Z'),
  ('sub-002', 'user-active-002', 100.00, '2099-12-31T23:59:59Z')
ON CONFLICT (id) DO NOTHING;
