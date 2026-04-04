-- Migration: make coupons.valid_until nullable
-- Date: 2026-04-04

ALTER TABLE coupons
  ALTER COLUMN valid_until DROP NOT NULL;
