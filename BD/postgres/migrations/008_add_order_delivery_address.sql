-- Migration: 008_add_order_delivery_address
-- Date: 2026-04-04
-- Description: add delivery address field for admin/manual order editing and creation

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS delivery_address TEXT;
