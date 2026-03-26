/**
 * Servicio para funcionalidades administrativas
 * Incluye gestión de estadísticas, órdenes, usuarios y reportes
 */

import { apiClient } from '@/lib/api-client';
import { Order } from './orderService';
export { 
  createProduct, 
  updateProduct, 
  deleteProduct, 
  updateProductStock 
} from './catalogService';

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

interface AdminOrderApiResponse {
  id: number;
  user_id: number;
  order_number: string;
  total_clp?: number;
  total_amount?: number;
  status: string;
  payment_status: string;
  delivery_address?: string;
  created_at: string;
  updated_at: string;
}

interface AdminOrderItemApiResponse {
  id: number;
  order_id: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  price_clp_per_unit?: number;
  unit_price?: number;
}

function normalizeAdminOrder(order: AdminOrderApiResponse): Order {
  return {
    id: order.id,
    user_id: order.user_id,
    order_number: order.order_number,
    total_clp: order.total_clp ?? order.total_amount ?? 0,
    status: order.status as Order['status'],
    payment_status: order.payment_status as Order['payment_status'],
    delivery_address: order.delivery_address || '',
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

function normalizeAdminOrderItem(item: AdminOrderItemApiResponse): OrderItem {
  return {
    id: item.id,
    order_id: item.order_id,
    product_id: item.product_id,
    product_name: item.product_name,
    quantity: item.quantity,
    price_clp_per_unit: item.price_clp_per_unit ?? item.unit_price ?? 0,
  };
}

/**
 * Obtiene todas las órdenes (admin)
 */
export async function getAllOrders(): Promise<Order[]> {
  try {
    const response = await apiClient.get<AdminOrderApiResponse[]>('/admin/orders');
    return response.map(normalizeAdminOrder);
  } catch (error) {
    console.error('Error fetching all orders:', error);
    return [];
  }
}

/**
 * Obtiene órdenes con paginación (admin)
 */
export async function getOrdersPaginated(page: number = 1, limit: number = 50, status?: string): Promise<{ orders: Order[], total: number, page: number, total_pages: number }> {
  try {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (status) params.append('status', status);

    const response = await apiClient.get<any>(`/admin/orders?${params.toString()}`);
    
    return {
      orders: (response.data || []).map(normalizeAdminOrder),
      total: response.meta?.total || 0,
      page: response.meta?.page || page,
      total_pages: response.meta?.total_pages || 1,
    };
  } catch (error) {
    console.error('Error fetching paginated orders:', error);
    return { orders: [], total: 0, page: 1, total_pages: 1 };
  }
}

/**
 * Obtiene detalles completos de una orden (admin)
 */
export async function getOrderDetails(orderId: number): Promise<OrderDetails> {
  try {
    const response = await apiClient.get<{ order: AdminOrderApiResponse; items: AdminOrderItemApiResponse[] }>(
      `/orders/${orderId}`
    );
    return {
      ...normalizeAdminOrder(response.order),
      items: response.items.map(normalizeAdminOrderItem)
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
 */
export async function cancelOrder(_orderId: number, _reason: string): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/admin/orders/${_orderId}/cancel`, {
    reason: _reason,
  });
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

interface AdminUserApiResponse {
  id: number;
  email: string;
  firstName?: string;
  lastName?: string;
  role: string;
  phone?: string;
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
    const response = await apiClient.get<AdminUserApiResponse[]>('/admin/users');
    const mappedUsers = response.map((user) => {
      const fullName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      const normalizedRole = user.role.toLowerCase();
      const role: User['role'] =
        normalizedRole === 'admin' || normalizedRole === 'driver' || normalizedRole === 'customer'
          ? normalizedRole
          : 'customer';

      return {
        id: user.id,
        email: user.email,
        name: fullName || user.email,
        role,
        phone: user.phone,
        is_active: true,
        created_at: user.created_at,
        updated_at: user.updated_at,
      };
    });

    return mappedUsers.filter((user) => {
      const roleMatches = !_filters.role || user.role === _filters.role;
      const activeMatches = _filters.is_active === undefined || user.is_active === _filters.is_active;
      const searchMatches =
        !_filters.search ||
        user.email.toLowerCase().includes(_filters.search.toLowerCase()) ||
        user.name.toLowerCase().includes(_filters.search.toLowerCase()) ||
        (!!user.phone && user.phone.includes(_filters.search));

      return roleMatches && activeMatches && searchMatches;
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
}

/**
 * Obtiene detalles de un usuario (admin)
 */
export async function getUserDetails(_userId: number): Promise<User> {
  const user = await apiClient.get<AdminUserApiResponse>(`/admin/users/${_userId}`);

  const fullName = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();

  const normalizedRole = user.role.toLowerCase();
  const role: User['role'] =
    normalizedRole === 'admin' || normalizedRole === 'driver' || normalizedRole === 'customer'
      ? normalizedRole
      : 'customer';

  return {
    id: user.id,
    email: user.email,
    name: fullName || user.email,
    role,
    phone: user.phone,
    is_active: true,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

/**
 * Actualiza el rol de un usuario (admin)
 */
export async function updateUserRole(
  _userId: number,
  _role: User['role']
): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/admin/users/${_userId}/role`, {
    role: _role,
  });
}

/**
 * Activa o desactiva un usuario (admin)
 * NOTA: Requiere columna/backend de estado de usuario no disponible actualmente
 */
export async function toggleUserStatus(_userId: number, _isActive: boolean): Promise<{ message: string }> {
  console.warn('toggleUserStatus: Backend endpoint not implemented yet');
  throw new Error('Feature not implemented');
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

interface ShipmentApiResponse {
  id: number;
  order_id: number;
  driver_id?: number;
  driver_name?: string;
  status: Shipment['status'];
  current_latitude?: number;
  current_longitude?: number;
  estimated_arrival?: string;
  actual_arrival?: string;
  current_lat?: number;
  current_lng?: number;
  estimated_eta?: string;
  actual_delivery?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Obtiene todos los envíos (admin)
 */
export async function getAllShipments(): Promise<Shipment[]> {
  try {
    const response = await apiClient.get<ShipmentApiResponse[]>('/admin/shipments');
    return response.map((shipment) => ({
      id: shipment.id,
      order_id: shipment.order_id,
      driver_id: shipment.driver_id || 0,
      driver_name: shipment.driver_name,
      status: shipment.status,
      current_latitude: shipment.current_latitude ?? shipment.current_lat,
      current_longitude: shipment.current_longitude ?? shipment.current_lng,
      estimated_arrival: shipment.estimated_arrival ?? shipment.estimated_eta,
      actual_arrival: shipment.actual_arrival ?? shipment.actual_delivery,
      created_at: shipment.created_at,
      updated_at: shipment.updated_at,
    }));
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
 */
export async function updateShipmentStatus(
  _shipmentId: number,
  _status: Shipment['status']
): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/admin/shipments/${_shipmentId}/status`, {
    status: _status,
  });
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
    if (filters.period) params.append('period', filters.period);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    
    const response = await apiClient.get<any>(`/admin/reports/sales?${params.toString()}`);
    return {
      period: response.period || filters.period || 'custom',
      total_orders: response.total_orders || 0,
      total_revenue: response.total_revenue ?? response.total_sales ?? 0,
      average_order_value: response.average_order_value ?? response.average_order ?? 0,
      top_products: response.top_products || [],
      paid_orders: response.paid_orders || 0,
      pending_orders: response.pending_orders || 0,
      start_date: response.start_date,
      end_date: response.end_date,
    };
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
 * Función auxiliar para exportar reportes (DRY)
 */
async function exportReport(endpoint: string, filters: ReportFilters = {}): Promise<Blob> {
  const params = new URLSearchParams();
  if (filters.start_date) params.append('start_date', filters.start_date);
  if (filters.end_date) params.append('end_date', filters.end_date);

  const token = typeof window !== 'undefined'
    ? document.cookie
        .split(';')
        .find((cookie) => cookie.trim().startsWith('auth_token='))
        ?.split('=')[1]
    : undefined;

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const query = params.toString();
  const fullEndpoint = query ? `${endpoint}?${query}` : endpoint;

  const response = await fetch(`${baseUrl}${fullEndpoint}`, {
    method: 'GET',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Error exporting report from ${endpoint}`);
  }

  return response.blob();
}

/**
 * Exporta órdenes a CSV (admin)
 */
export async function exportOrdersCSV(filters: ReportFilters = {}): Promise<Blob> {
  return exportReport('/admin/reports/orders/csv', filters);
}

/**
 * Exporta órdenes a PDF (admin)
 */
export async function exportOrdersPDF(filters: ReportFilters = {}): Promise<Blob> {
  return exportReport('/admin/reports/orders/pdf', filters);
}

// ==================== PRODUCTOS ====================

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
 * Actualiza stock masivo de productos (admin)
 */
export async function bulkUpdateStock(
  updates: Array<{ product_id: number; quantity: number }>
): Promise<{ message: string; updated_count: number }> {
  const { updateProductStock } = await import('./catalogService');
  let updatedCount = 0;

  for (const update of updates) {
    await updateProductStock(update.product_id, update.quantity);
    updatedCount += 1;
  }

  return {
    message: 'Bulk stock update completed',
    updated_count: updatedCount,
  };
}
