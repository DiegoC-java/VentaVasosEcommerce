/**
 * Servicio para funcionalidades administrativas
 * Incluye gestión de estadísticas, órdenes, usuarios y reportes
 */

import { apiClient } from '@/lib/api-client';
import { Order } from './orderService';

// ==================== ESTADÍSTICAS ====================

export interface AdminStats {
  totalProducts: number;
  lowStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  totalUsers: number;
  revenueThisMonth?: number;
  ordersThisMonth?: number;
}

/**
 * Obtiene estadísticas del dashboard de admin
 */
export async function getAdminStats(): Promise<AdminStats> {
  try {
    // Obtener datos de diferentes endpoints
    const [products, orders, users] = await Promise.all([
      apiClient.get<any>('/products?limit=1000'),
      getAllOrders(),
      getAllUsers()
    ]);

    const productsData = products.products || [];
    const lowStock = productsData.filter((p: any) => p.stock < 10);
    const pending = orders.filter((o: Order) => o.status === 'PENDING');
    const totalRevenue = orders.reduce((sum: number, o: Order) => sum + o.total_clp, 0);

    // Calcular estadísticas del mes actual
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const ordersThisMonth = orders.filter((o: Order) => 
      new Date(o.created_at) >= firstDayOfMonth
    );
    const revenueThisMonth = ordersThisMonth.reduce((sum: number, o: Order) => 
      sum + o.total_clp, 0
    );

    return {
      totalProducts: productsData.length,
      lowStockProducts: lowStock.length,
      totalOrders: orders.length,
      pendingOrders: pending.length,
      totalRevenue,
      totalUsers: users.length,
      revenueThisMonth,
      ordersThisMonth: ordersThisMonth.length
    };
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    throw error;
  }
}

// ==================== ÓRDENES ====================

export interface OrderDetails extends Order {
  items: OrderItem[];
  customer?: User;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  price_clp_per_unit: number;
}

/**
 * Obtiene todas las órdenes (admin)
 */
export async function getAllOrders(): Promise<Order[]> {
  try {
    const response = await apiClient.get<Order[]>('/admin/orders');
    return response;
  } catch (error) {
    console.error('Error fetching all orders:', error);
    return [];
  }
}

/**
 * Obtiene detalles completos de una orden (admin)
 */
export async function getOrderDetails(orderId: number): Promise<OrderDetails> {
  try {
    const response = await apiClient.get<{ order: Order; items: OrderItem[] }>(
      `/orders/${orderId}`
    );
    return {
      ...response.order,
      items: response.items
    };
  } catch (error) {
    console.error('Error fetching order details:', error);
    throw error;
  }
}

/**
 * Actualiza el estado de una orden (admin)
 */
export async function updateOrderStatus(
  orderId: number,
  status: Order['status']
): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/admin/orders/${orderId}/status`, {
    status
  });
}

/**
 * Actualiza el estado de pago de una orden (admin)
 */
export async function updatePaymentStatus(
  orderId: number,
  paymentStatus: Order['payment_status']
): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/admin/orders/${orderId}/payment-status`, {
    payment_status: paymentStatus
  });
}

/**
 * Cancela una orden (admin)
 * NOTA: Backend no implementado aún
 */
export async function cancelOrder(_orderId: number, _reason: string): Promise<{ message: string }> {
  console.warn('cancelOrder: Backend endpoint not implemented yet');
  return { message: 'Feature not implemented' };
}

// ==================== USUARIOS ====================

export interface User {
  id: number;
  email: string;
  name: string;
  role: 'customer' | 'driver' | 'admin';
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserFilters {
  role?: string;
  is_active?: boolean;
  search?: string;
}

/**
 * Obtiene todos los usuarios (admin)
 */
export async function getAllUsers(_filters: UserFilters = {}): Promise<User[]> {
  try {
    const response = await apiClient.get<User[]>('/admin/users');
    return response;
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
}

/**
 * Obtiene detalles de un usuario (admin)
 * NOTA: Backend no implementado aún
 */
export async function getUserDetails(_userId: number): Promise<User> {
  console.warn('getUserDetails: Backend endpoint not implemented yet');
  throw new Error('Feature not implemented');
}

/**
 * Actualiza el rol de un usuario (admin)
 * NOTA: Backend no implementado aún
 */
export async function updateUserRole(
  _userId: number,
  _role: User['role']
): Promise<{ message: string }> {
  console.warn('updateUserRole: Backend endpoint not implemented yet');
  return { message: 'Feature not implemented' };
}

/**
 * Activa o desactiva un usuario (admin)
 * NOTA: Backend no implementado aún
 */
export async function toggleUserStatus(_userId: number, _isActive: boolean): Promise<{ message: string }> {
  console.warn('toggleUserStatus: Backend endpoint not implemented yet');
  return { message: 'Feature not implemented' };
}

/**
 * Elimina un usuario (admin)
 */
export async function deleteUser(userId: number): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(`/admin/users/${userId}`);
}

// ==================== ENVÍOS ====================

export interface Shipment {
  id: number;
  order_id: number;
  driver_id: number;
  driver_name?: string;
  status: 'PENDING' | 'DISPATCHED' | 'IN_TRANSIT' | 'DELIVERED' | 'FAILED';
  current_latitude?: number;
  current_longitude?: number;
  estimated_arrival?: string;
  actual_arrival?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Obtiene todos los envíos (admin)
 */
export async function getAllShipments(): Promise<Shipment[]> {
  try {
    const response = await apiClient.get<Shipment[]>('/admin/shipments');
    return response;
  } catch (error) {
    console.error('Error fetching shipments:', error);
    return [];
  }
}

/**
 * Asigna un driver a un envío (admin)
 */
export async function assignDriver(
  shipmentId: number,
  driverId: number
): Promise<{ message: string }> {
  return apiClient.post<{ message: string }>(`/admin/shipments/${shipmentId}/assign`, {
    driver_id: driverId
  });
}

/**
 * Actualiza el estado de un envío (admin)
 * NOTA: Backend no implementado aún
 */
export async function updateShipmentStatus(
  _shipmentId: number,
  _status: Shipment['status']
): Promise<{ message: string }> {
  console.warn('updateShipmentStatus: Backend endpoint not implemented yet');
  return { message: 'Feature not implemented' };
}

// ==================== REPORTES ====================

export interface SalesReport {
  period: string;
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
  top_products: Array<{
    product_id: number;
    product_name: string;
    quantity_sold: number;
    revenue: number;
  }>;
}

export interface ReportFilters {
  start_date?: string;
  end_date?: string;
  period?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

/**
 * Obtiene reporte de ventas (admin)
 */
export async function getSalesReport(filters: ReportFilters = {}): Promise<any> {
  try {
    const params = new URLSearchParams();
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    
    const response = await apiClient.get<any>(`/admin/reports/sales?${params.toString()}`);
    return response;
  } catch (error) {
    console.error('Error fetching sales report:', error);
    throw error;
  }
}

/**
 * Obtiene reporte de inventario (admin)
 */
export async function getInventoryReport(): Promise<any> {
  try {
    const response = await apiClient.get<any>('/admin/reports/inventory');
    return response;
  } catch (error) {
    console.error('Error fetching inventory report:', error);
    throw error;
  }
}

/**
 * Exporta órdenes a CSV (admin)
 * NOTA: Backend no implementado aún
 */
export async function exportOrdersCSV(_filters: ReportFilters = {}): Promise<Blob> {
  console.warn('exportOrdersCSV: Backend endpoint not implemented yet');
  // Retornar blob vacío
  return new Blob(['Feature not implemented'], { type: 'text/plain' });
}

// ==================== PRODUCTOS (admin functions) ====================

export interface ProductPayload {
  sku: string;
  name: string;
  description?: string;
  base_price_clp: number;
  stock: number;
  material?: string;
  capacity?: number;
  color?: string;
  weight?: number;
  height?: number;
  width?: number;
  length?: number;
  images?: string[];
}

/**
 * Crea un nuevo producto (admin)
 */
export async function createProduct(product: ProductPayload): Promise<any> {
  return apiClient.post('/products', product);
}

/**
 * Actualiza un producto existente (admin)
 */
export async function updateProduct(productId: number, product: ProductPayload): Promise<any> {
  return apiClient.put(`/products/${productId}`, product);
}

/**
 * Elimina un producto (admin)
 */
export async function deleteProduct(productId: number): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(`/products/${productId}`);
}

/**
 * Actualiza stock de un producto (admin)
 */
export async function updateProductStock(
  productId: number,
  quantity: number
): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/products/${productId}/stock`, {
    quantity
  });
}

/**
 * Actualiza stock masivo de productos (admin)
 * NOTA: Backend no implementado - usar /products/{id}/stock individual
 */
export async function bulkUpdateStock(
  _updates: Array<{ product_id: number; quantity: number }>
): Promise<{ message: string; updated_count: number }> {
  console.warn('bulkUpdateStock: Backend endpoint not implemented yet');
  return { message: 'Feature not implemented', updated_count: 0 };
}
