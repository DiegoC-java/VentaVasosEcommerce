import { API_INTERNAL_URL, API_BASE_URL } from '@/lib/api-config';
import { Product } from '@/types/models';

export type { Product };

export interface ProductFilters {
  categoria?: string;
  precioMin?: number;
  precioMax?: number;
  ordenar?: string;
  busqueda?: string;
  soloStock?: boolean;
  minRating?: number;
}

export interface ProductsResult {
  productos: any[];
  total: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface StockCheckItem {
  product_id: number;
  quantity: number;
}

export interface StockCheckResult {
  all_available: boolean;
  available: Array<{
    product_id: number;
    product_name: string;
    requested: number;
    available: number;
  }>;
  unavailable: Array<{
    product_id: number;
    product_name?: string;
    requested: number;
    available: number;
    reason: 'insufficient_stock' | 'product_not_found';
  }>;
}

const ITEMS_PER_PAGE = 12;

/**
 * Obtiene productos con filtros y paginación
 * Sigue Single Responsibility Principle - solo maneja lógica de productos
 */
export async function obtenerProductos(
  pagina: number = 1,
  filters: ProductFilters = {}
): Promise<ProductsResult> {
  const { categoria, precioMin, precioMax, ordenar, busqueda, soloStock, minRating } = filters;

  const params = new URLSearchParams({
    page: pagina.toString(),
    limit: ITEMS_PER_PAGE.toString(),
  });

  if (categoria) {
    params.append('material', categoria);
  }
  if (precioMin) {
    params.append('min_price', precioMin.toString());
  }
  if (precioMax) {
    params.append('max_price', precioMax.toString());
  }
  if (busqueda) {
    params.append('search', busqueda);
  }
  if (soloStock) {
    params.append('in_stock', 'true');
  }
  if (minRating && minRating > 0) {
    params.append('min_rating', minRating.toString());
  }
  if (ordenar) {
    let sortValue = ordenar;
    if (ordenar === 'precio-desc') {
      sortValue = 'price_desc';
    } else if (ordenar === 'precio-asc') {
      sortValue = 'price_asc';
    } else if (ordenar === 'nombre') {
      sortValue = 'name';
    } else if (ordenar === 'rating') {
      sortValue = 'rating';
    } else if (ordenar === 'popular') {
      sortValue = 'popular';
    }
    params.append('sort', sortValue);
  }

  const response = await fetch(`${API_INTERNAL_URL}/products?${params.toString()}`);
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.error?.message || 'Error al obtener productos');
  }

  const productos = result.data || [];
  const total = result.meta?.total || productos.length;

  return {
    productos,
    total,
    totalPaginas: Math.ceil(total / ITEMS_PER_PAGE),
    paginaActual: pagina,
  };
}

/**
 * Verifica disponibilidad de stock para múltiples productos
 * Usado antes del checkout para validar que hay stock suficiente
 */
export async function checkStockAvailability(items: StockCheckItem[]): Promise<StockCheckResult> {
  const response = await fetch(`${API_BASE_URL}/products/check-stock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ items }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.error?.message || 'Error al verificar stock');
  }

  return result.data;
}

/**
 * Obtiene un producto por ID (cliente)
 */
export async function obtenerProducto(id: number): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/products/${id}`);
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.error?.message || 'Producto no encontrado');
  }

  return result.data;
}
