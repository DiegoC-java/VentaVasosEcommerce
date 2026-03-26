/**
 * Tipos compartidos de productos
 * Unifica las diferentes definiciones que existían en catalogService y productService
 */

export interface Product {
  id: number;
  sku: string;
  name: string;
  description?: string;
  base_price_clp: number;
  stock: number;
  material?: string;
  capacity_ml?: number;
  is_active?: boolean;
  images?: string[];
  image_url?: string;
  rating?: number;
  reviews?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Order {
  id: number;
  user_id?: number;
  order_number: string;
  total_amount?: number;
  total_clp?: number;
  discount_amount?: number;
  coupon_code?: string;
  status: 'PENDING' | 'CONFIRMED' | 'DISPATCHED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
  payment_status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED';
  delivery_address?: string;
  created_at: string;
  updated_at?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  price_clp_per_unit: number;
  unit_price?: number;
}

export interface Shipment {
  id: number;
  order_id: number;
  driver_id: number;
  driver_name?: string;
  status: string;
  tracking_id?: string;
  current_latitude?: number;
  current_longitude?: number;
  current_lat?: number;
  current_lng?: number;
  estimated_arrival?: string;
  estimated_eta?: string;
  actual_arrival?: string;
  actual_delivery?: string;
  created_at: string;
  updated_at: string;
}
