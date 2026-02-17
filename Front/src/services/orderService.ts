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
  delivery_address: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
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

export interface CreateOrderRequest {
  delivery_address: string;
  latitude: number;
  longitude: number;
}

export interface PaymentResponse {
  payment_url: string;
  status: string;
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
 * Crea una orden desde el carrito
 */
export async function createOrder(data: CreateOrderRequest): Promise<Order> {
  return apiClient.post<Order>('/orders', data);
}

/**
 * Obtiene detalles de una orden
 */
export async function getOrder(orderId: number): Promise<{ order: Order; items: OrderItem[] }> {
  return apiClient.get<{ order: Order; items: OrderItem[] }>(`/orders/${orderId}`);
}

/**
 * Obtiene todas las órdenes del usuario actual
 */
export async function getUserOrders(userId: number): Promise<Order[]> {
  return apiClient.get<Order[]>(`/orders/user/${userId}`);
}

/**
 * Procesa el pago de una orden (redirige a Webpay)
 */
export async function processPayment(orderId: number, paymentMethod: string = 'webpay'): Promise<PaymentResponse> {
  return apiClient.post<PaymentResponse>(`/orders/${orderId}/payment`, {
    payment_method: paymentMethod,
  });
}
