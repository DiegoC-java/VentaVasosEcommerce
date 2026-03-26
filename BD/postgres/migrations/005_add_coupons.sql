-- Migration: Add coupons/discount codes table
-- Created: 2026-03-26

-- Primero agregar columnas a la tabla orders
ALTER TABLE orders 
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50);

CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENTAGE', 'FIXED')),
  discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),
  min_purchase_amount DECIMAL(10, 2) DEFAULT 0,
  max_discount_amount DECIMAL(10, 2),
  usage_limit INTEGER,
  used_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  valid_from TIMESTAMP DEFAULT NOW(),
  valid_until TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT check_discount_percentage CHECK (
    discount_type != 'PERCENTAGE' OR discount_value <= 100
  )
);

CREATE TABLE IF NOT EXISTS coupon_usage (
  id SERIAL PRIMARY KEY,
  coupon_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  order_id INTEGER NOT NULL,
  discount_applied DECIMAL(10, 2) NOT NULL,
  used_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT fk_coupon_usage_coupon 
    FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
  CONSTRAINT fk_coupon_usage_user 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_coupon_usage_order 
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_is_active ON coupons(is_active);
CREATE INDEX idx_coupons_valid_until ON coupons(valid_until);
CREATE INDEX idx_coupon_usage_coupon_id ON coupon_usage(coupon_id);
CREATE INDEX idx_coupon_usage_user_id ON coupon_usage(user_id);
CREATE INDEX idx_coupon_usage_order_id ON coupon_usage(order_id);

COMMENT ON TABLE coupons IS 'Discount coupons and promotional codes';
COMMENT ON TABLE coupon_usage IS 'Track coupon usage by users';

-- Insertar cupones de ejemplo
INSERT INTO coupons (code, discount_type, discount_value, min_purchase_amount, usage_limit, valid_until)
VALUES 
  ('BIENVENIDO10', 'PERCENTAGE', 10, 5000, 100, NOW() + INTERVAL '30 days'),
  ('VERANO2026', 'PERCENTAGE', 15, 10000, 50, NOW() + INTERVAL '60 days'),
  ('PRIMERACOMPRA', 'FIXED', 2000, 0, 200, NOW() + INTERVAL '90 days'),
  ('VIP20', 'PERCENTAGE', 20, 20000, 25, NOW() + INTERVAL '45 days');
