/**
 * Servicio para funcionalidades administrativas
 * Incluye gestión de estadísticas, órdenes, usuarios y reportes
 */

import { apiClient } from '@/lib/api-client';
import { Order } from './orderService';
import { getApiAuthToken } from '@/lib/auth-client';
import { deleteImage } from '@/lib/upload';
import {
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct as deleteCatalogProduct,
  getProductById,
} from './catalogService';
export { 
  createProduct, 
  updateProduct, 
  updateProductStock 
};

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asOptionalNumber(value: unknown): number | undefined {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toDateOrNull(value: unknown): Date | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Elimina un producto y, en paralelo, intenta limpiar sus imágenes de MinIO.
 * Si la limpieza de imágenes falla, no revierte el borrado del producto.
 */
export async function deleteProduct(productId: number): Promise<{ message: string }> {
  let imageUrls: string[] = [];

  try {
    const product = await getProductById(productId);
    const maybeImages = (product as unknown as { images?: string[]; image_url?: string }).images;
    const maybeSingleImage = (product as unknown as { image_url?: string }).image_url;
    if (Array.isArray(maybeImages)) {
      imageUrls = maybeImages.filter(Boolean);
    } else if (typeof maybeSingleImage === 'string' && maybeSingleImage.trim() !== '') {
      imageUrls = [maybeSingleImage];
    }
  } catch {
    // Si no se puede leer el producto previo, seguimos con el borrado igual.
  }

  const result = await deleteCatalogProduct(productId);

  if (imageUrls.length > 0) {
    const cleanupResults = await Promise.allSettled(imageUrls.map((url) => deleteImage(url)));
    const failedCleanup = cleanupResults.filter((entry) => entry.status === 'rejected').length;
    if (failedCleanup > 0) {
      console.warn(`Producto eliminado, pero ${failedCleanup} imagen(es) no pudieron borrarse de MinIO`);
    }
  }

  return result;
}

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

    const productsData = asArray<any>((products as any)?.products ?? (products as any)?.data ?? products);
    const ordersData = asArray<Order>(orders);
    const usersData = asArray<User>(users);

    const lowStock = productsData.filter((p: any) => asNumber(p?.stock) < 10);
    const pending = ordersData.filter((o: Order) => o.status === 'PENDING');
    const totalRevenue = ordersData.reduce((sum: number, o: Order) => sum + asNumber(o.total_clp), 0);

    // Calcular estadísticas del mes actual
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const ordersThisMonth = ordersData.filter((o: Order) => {
      const createdAt = toDateOrNull(o.created_at);
      return !!createdAt && createdAt >= firstDayOfMonth;
    });
    const revenueThisMonth = ordersThisMonth.reduce((sum: number, o: Order) => 
      sum + asNumber(o.total_clp), 0
    );

    return {
      totalProducts: productsData.length,
      lowStockProducts: lowStock.length,
      totalOrders: ordersData.length,
      pendingOrders: pending.length,
      totalRevenue,
      totalUsers: usersData.length,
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

export interface ManualOrderItemInput {
  sku: string;
  quantity: number;
  unit_price?: number;
}

export interface CreateManualOrderInput {
  user_id: number;
  delivery_address: string;
  region?: string;
  items: ManualOrderItemInput[];
}

export interface UpdateOrderInput {
  delivery_address: string;
  region?: string;
}

interface AdminOrderApiResponse {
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
    id: asNumber(order?.id),
    user_id: asNumber(order?.user_id),
    order_number: asString(order?.order_number),
    total_clp: asNumber(order?.total_clp ?? order?.total_amount),
    status: asString(order?.status, 'PENDING') as Order['status'],
    payment_status: asString(order?.payment_status, 'PENDING') as Order['payment_status'],
    region: asString(order?.region),
    delivery_address: asString(order?.delivery_address),
    created_at: asString(order?.created_at),
    updated_at: asString(order?.updated_at),
  };
}

function normalizeAdminOrderItem(item: AdminOrderItemApiResponse): OrderItem {
  return {
    id: asNumber(item?.id),
    order_id: asNumber(item?.order_id),
    product_id: asNumber(item?.product_id),
    product_name: asString(item?.product_name),
    quantity: asNumber(item?.quantity),
    price_clp_per_unit: asNumber(item?.price_clp_per_unit ?? item?.unit_price),
  };
}

/**
 * Obtiene todas las órdenes (admin)
 */
export async function getAllOrders(): Promise<Order[]> {
  try {
    const response = await apiClient.get<unknown>('/admin/orders');
    const orders = asArray<AdminOrderApiResponse>(
      (response as any)?.data ?? (response as any)?.orders ?? response
    );
    return orders.map(normalizeAdminOrder);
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
    const rows = asArray<AdminOrderApiResponse>(response?.data ?? response?.orders ?? response);
    
    return {
      orders: rows.map(normalizeAdminOrder),
      total: asNumber(response?.meta?.total ?? response?.total, rows.length),
      page: asNumber(response?.meta?.page ?? response?.page, page),
      total_pages: asNumber(response?.meta?.total_pages ?? response?.total_pages, 1),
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
    const response = await apiClient.get<{ order?: AdminOrderApiResponse; items?: AdminOrderItemApiResponse[] }>(
      `/orders/${orderId}`
    );

    if (!response?.order) {
      throw new Error('Orden no encontrada');
    }

    return {
      ...normalizeAdminOrder(response.order),
      items: asArray<AdminOrderItemApiResponse>(response.items).map(normalizeAdminOrderItem)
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

export async function updateOrder(
  orderId: number,
  data: UpdateOrderInput
): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/admin/orders/${orderId}`, data);
}

export async function deleteOrder(orderId: number): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(`/admin/orders/${orderId}`);
}

export async function createManualOrder(
  data: CreateManualOrderInput
): Promise<Order> {
  const response = await apiClient.post<AdminOrderApiResponse>('/admin/orders/manual', data);
  return normalizeAdminOrder(response);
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
    const response = await apiClient.get<unknown>('/admin/users');
    const users = asArray<AdminUserApiResponse>((response as any)?.users ?? (response as any)?.data ?? response);
    const mappedUsers = users.map((user) => {
      const fullName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      const normalizedRole = asString(user.role).toLowerCase();
      const role: User['role'] =
        normalizedRole === 'admin' || normalizedRole === 'driver' || normalizedRole === 'customer'
          ? normalizedRole
          : 'customer';

      return {
        id: user.id,
        email: asString(user.email),
        name: fullName || asString(user.email),
        role,
        phone: asString(user.phone),
        is_active: true,
        created_at: asString(user.created_at),
        updated_at: asString(user.updated_at),
      };
    });

    const normalizedSearch = asString(_filters.search).toLowerCase();

    return mappedUsers.filter((user) => {
      const roleMatches = !_filters.role || user.role === _filters.role;
      const activeMatches = _filters.is_active === undefined || user.is_active === _filters.is_active;
      const searchMatches =
        !normalizedSearch ||
        asString(user.email).toLowerCase().includes(normalizedSearch) ||
        asString(user.name).toLowerCase().includes(normalizedSearch) ||
        asString(user.phone).includes(normalizedSearch);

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

  const normalizedRole = asString(user.role).toLowerCase();
  const role: User['role'] =
    normalizedRole === 'admin' || normalizedRole === 'driver' || normalizedRole === 'customer'
      ? normalizedRole
      : 'customer';

  return {
    id: user.id,
    email: asString(user.email),
    name: fullName || asString(user.email),
    role,
    phone: asString(user.phone),
    is_active: true,
    created_at: asString(user.created_at),
    updated_at: asString(user.updated_at),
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
    const response = await apiClient.get<unknown>('/admin/shipments');
    const shipments = asArray<ShipmentApiResponse>((response as any)?.shipments ?? (response as any)?.data ?? response);
    return shipments.map((shipment) => ({
      id: asNumber(shipment?.id),
      order_id: asNumber(shipment?.order_id),
      driver_id: asNumber(shipment?.driver_id, 0),
      driver_name: asString(shipment?.driver_name),
      status: asString(shipment?.status, 'PENDING') as Shipment['status'],
      current_latitude: asOptionalNumber(shipment?.current_latitude ?? shipment?.current_lat),
      current_longitude: asOptionalNumber(shipment?.current_longitude ?? shipment?.current_lng),
      estimated_arrival: asString(shipment?.estimated_arrival ?? shipment?.estimated_eta),
      actual_arrival: asString(shipment?.actual_arrival ?? shipment?.actual_delivery),
      created_at: asString(shipment?.created_at),
      updated_at: asString(shipment?.updated_at),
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
    const topProducts = asArray<any>(response?.top_products).map((item) => ({
      product_id: asNumber(item?.product_id),
      product_name: asString(item?.product_name, 'Sin nombre'),
      quantity_sold: asNumber(item?.quantity_sold),
      revenue: asNumber(item?.revenue),
    }));

    return {
      period: asString(response?.period, filters.period || 'custom'),
      total_orders: asNumber(response?.total_orders),
      total_revenue: asNumber(response?.total_revenue ?? response?.total_sales),
      average_order_value: asNumber(response?.average_order_value ?? response?.average_order),
      top_products: topProducts,
      paid_orders: asNumber(response?.paid_orders),
      pending_orders: asNumber(response?.pending_orders),
      start_date: asString(response?.start_date),
      end_date: asString(response?.end_date),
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
    return {
      total_products: asNumber(response?.total_products),
      low_stock_products: asNumber(response?.low_stock_products),
      out_of_stock_products: asNumber(response?.out_of_stock_products),
      total_inventory_value: asNumber(response?.total_inventory_value ?? response?.total_value),
      total_value: asNumber(response?.total_value ?? response?.total_inventory_value),
    };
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

  const token = await getApiAuthToken();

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
