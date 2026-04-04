/**
 * Servicio para gestión de carrito y órdenes - conectado al Order Service via API Gateway
 */

import { apiClient } from '@/lib/api-client';

export interface CartItem {
  product_id: number;
  quantity: number;
  price: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
  updated_at: number;
}

export interface Order {
  id: number;
  user_id: number;
  order_number: string;
  total_clp: number;
  status: 'PENDING' | 'CONFIRMED' | 'DISPATCHED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
  payment_status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED';
  region?: string;
  delivery_address: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  created_at: string;
  updated_at: string;
}

interface OrderApiResponse {
  id: number;
  user_id: number;
  order_number: string;
  total_clp?: number;
  total_amount?: number;
  status: string;
  payment_status: string;
  region?: string;
  delivery_address?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price_clp_per_unit: number;
}

interface OrderItemApiResponse {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price_clp_per_unit?: number;
  unit_price?: number;
}

export interface CreateOrderRequest {
  delivery_address: string;
  latitude: number;
  longitude: number;
  coupon_code?: string;
}

export interface PaymentResponse {
  payment_url: string;
  status: string;
}

function normalizeOrder(order: OrderApiResponse): Order {
  return {
    id: order.id,
    user_id: order.user_id,
    order_number: order.order_number,
    total_clp: order.total_clp ?? order.total_amount ?? 0,
    status: order.status as Order['status'],
    payment_status: order.payment_status as Order['payment_status'],
    region: order.region,
    delivery_address: order.delivery_address || '',
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

function normalizeOrderItem(item: OrderItemApiResponse): OrderItem {
  return {
    id: item.id,
    order_id: item.order_id,
    product_id: item.product_id,
    quantity: item.quantity,
    price_clp_per_unit: item.price_clp_per_unit ?? item.unit_price ?? 0,
  };
}

/**
 * Obtiene el carrito del usuario actual
 */
export async function getCart(): Promise<Cart> {
  return apiClient.get<Cart>('/cart');
}

/**
 * Agrega un producto al carrito
 */
export async function addToCart(productId: number, quantity: number, price: number): Promise<{ message: string }> {
  return apiClient.post<{ message: string }>('/cart/items', {
    product_id: productId,
    quantity,
    price,
  });
}

/**
 * Elimina un producto del carrito
 */
export async function removeFromCart(productId: number): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(`/cart/items/${productId}`);
}

/**
 * Vacía el carrito del usuario actual en backend
 */
export async function clearServerCart(): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>('/cart');
}

/**
 * Crea una orden desde el carrito
 */
export async function createOrder(data: CreateOrderRequest): Promise<Order> {
  const response = await apiClient.post<OrderApiResponse>('/orders', data);
  return normalizeOrder(response);
}

/**
 * Obtiene detalles de una orden
 */
export async function getOrder(orderId: number): Promise<{ order: Order; items: OrderItem[] }> {
  const response = await apiClient.get<{ order: OrderApiResponse; items: OrderItemApiResponse[] }>(`/orders/${orderId}`);
  return {
    order: normalizeOrder(response.order),
    items: response.items.map(normalizeOrderItem),
  };
}

/**
 * Obtiene todas las órdenes del usuario actual
 */
export async function getUserOrders(userId: number): Promise<Order[]> {
  const response = await apiClient.get<OrderApiResponse[]>(`/orders/user/${userId}`);
  return response.map(normalizeOrder);
}

/**
 * Procesa el pago de una orden (redirige a Webpay)
 */
export async function processPayment(orderId: number, paymentMethod: string = 'webpay'): Promise<PaymentResponse> {
  return apiClient.post<PaymentResponse>(`/orders/${orderId}/payment`, {
    payment_method: paymentMethod,
  });
}
