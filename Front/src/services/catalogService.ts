/**
 * Servicio para gestión de productos - conectado al Catalog Service via API Gateway
 */

import { apiClient } from '@/lib/api-client';
import { API_BASE_URL } from '@/lib/api-config';
import { getApiAuthToken } from '@/lib/auth-client';

export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string;
  base_price_clp: number;
  stock: number;
  material: string;
  capacity_ml: number;
  is_active: boolean;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface ProductFilters {
  material?: string;
  min_price?: number;
  max_price?: number;
  search?: string;
  in_stock?: boolean;
  min_rating?: number;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface ProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface DynamicPriceResponse {
  product_id: number;
  region: string;
  price: number;
  demand_multiplier: number;
  currency: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: {
    page?: number;
    per_page?: number;
    total?: number;
    total_pages?: number;
  };
}

function normalizeProductsPayload(payload: unknown, page: number, limit: number): ProductsResponse {
  if (Array.isArray(payload)) {
    return {
      products: payload as Product[],
      total: payload.length,
      page,
      limit,
      total_pages: Math.max(1, Math.ceil(payload.length / Math.max(1, limit))),
    };
  }

  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const products = Array.isArray(record.products)
      ? (record.products as Product[])
      : Array.isArray(record.items)
        ? (record.items as Product[])
        : [];

    const total = Number(record.total ?? products.length) || products.length;
    const totalPages = Number(record.total_pages ?? Math.ceil(total / Math.max(1, limit))) || 1;
    const currentPage = Number(record.page ?? page) || page;
    const currentLimit = Number(record.limit ?? limit) || limit;

    return {
      products,
      total,
      page: currentPage,
      limit: currentLimit,
      total_pages: totalPages,
    };
  }

  return {
    products: [],
    total: 0,
    page,
    limit,
    total_pages: 1,
  };
}

/**
 * Obtiene lista de productos con filtros y paginación
 */
export async function getProducts(filters: ProductFilters = {}): Promise<ProductsResponse> {
  const params = new URLSearchParams();
  
  if (filters.material) params.append('material', filters.material);
  if (filters.min_price) params.append('min_price', filters.min_price.toString());
  if (filters.max_price) params.append('max_price', filters.max_price.toString());
  if (filters.search) params.append('search', filters.search);
  if (filters.in_stock) params.append('in_stock', 'true');
  if (filters.min_rating) params.append('min_rating', filters.min_rating.toString());
  if (filters.sort) params.append('sort', filters.sort);
  if (filters.page) params.append('page', filters.page.toString());
  if (filters.limit) params.append('limit', filters.limit.toString());

  const query = params.toString();
  const endpoint = query ? `/products?${query}` : '/products';

  const requestedPage = filters.page || 1;
  const requestedLimit = filters.limit || 20;

  if (typeof window === 'undefined') {
    const payload = await apiClient.get<unknown>(endpoint);
    return normalizeProductsPayload(payload, requestedPage, requestedLimit);
  }

  const token = await getApiAuthToken();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('No se pudieron cargar los productos');
  }

  const envelope = (await response.json()) as ApiEnvelope<unknown>;
  if (!envelope.success) {
    throw new Error('No se pudieron cargar los productos');
  }

  const normalized = normalizeProductsPayload(envelope.data, requestedPage, requestedLimit);
  const meta = envelope.meta || {};

  return {
    ...normalized,
    total: Number(meta.total ?? normalized.total) || normalized.total,
    page: Number(meta.page ?? normalized.page) || normalized.page,
    limit: Number(meta.per_page ?? normalized.limit) || normalized.limit,
    total_pages: Number(meta.total_pages ?? normalized.total_pages) || normalized.total_pages,
  };
}

/**
 * Obtiene detalles de un producto por ID
 */
export async function getProductById(id: number): Promise<Product> {
  return apiClient.get<Product>(`/products/${id}`);
}

/**
 * Obtiene precio dinámico de un producto por región
 */
export async function getProductPrice(productId: number, region: string = 'SANTIAGO'): Promise<DynamicPriceResponse> {
  return apiClient.get<DynamicPriceResponse>(`/products/${productId}/price?region=${region}`);
}

/**
 * Actualiza el stock de un producto (solo admin)
 */
export async function updateProductStock(productId: number, quantity: number): Promise<{ message: string }> {
  return apiClient.patch<{ message: string }>(`/products/${productId}/stock`, { quantity });
}

/**
 * Crea un nuevo producto (solo admin)
 */
export async function createProduct(product: Partial<Product>): Promise<Product> {
  return apiClient.post<Product>('/products', product);
}

/**
 * Actualiza un producto existente (solo admin)
 */
export async function updateProduct(productId: number, product: Partial<Product>): Promise<Product> {
  return apiClient.put<Product>(`/products/${productId}`, product);
}

/**
 * Elimina un producto (solo admin)
 */
export async function deleteProduct(productId: number): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(`/products/${productId}`);
}
