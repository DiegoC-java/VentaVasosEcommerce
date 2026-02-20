const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

export interface ProductFilters {
  categoria?: string;
  precioMin?: number;
  precioMax?: number;
  ordenar?: string;
}

export interface ProductsResult {
  productos: any[];
  total: number;
  totalPaginas: number;
  paginaActual: number;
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
  const skip = (pagina - 1) * ITEMS_PER_PAGE;
  const { categoria, precioMin, precioMax, ordenar } = filters;

  // Construir query params para el API
  const params = new URLSearchParams({
    page: pagina.toString(),
    limit: ITEMS_PER_PAGE.toString(),
  });

  if (categoria) {
    params.append('material', categoria);
  }
  if (precioMin) {
    params.append('minPrice', precioMin.toString());
  }
  if (precioMax) {
    params.append('maxPrice', precioMax.toString());
  }
  if (ordenar) {
    params.append('sort', ordenar);
  }

  // Llamar al catalog-service a través del API Gateway
  const response = await fetch(`${API_URL}/catalog/products?${params.toString()}`);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error?.message || 'Error al obtener productos');
  }

  const { products: productos, total } = data.data;

  return {
    productos,
    total,
    totalPaginas: Math.ceil(total / ITEMS_PER_PAGE),
    paginaActual: pagina,
  };
}
