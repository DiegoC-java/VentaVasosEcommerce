-- Migration: Add target material scope to coupons
-- Date: 2026-04-04

ALTER TABLE coupons
  ADD COLUMN IF NOT EXISTS target_material VARCHAR(50);

CREATE INDEX IF NOT EXISTS idx_coupons_target_material ON coupons(target_material);
