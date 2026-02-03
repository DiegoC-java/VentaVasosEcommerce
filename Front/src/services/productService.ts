import { prisma } from '@/lib/prisma';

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

  // Construir where clause dinámicamente
  const where: any = {
    activo: true,
  };

  if (categoria) {
    where.categoria = categoria;
  }

  if (precioMin || precioMax) {
    where.precio = {};
    if (precioMin) where.precio.gte = precioMin;
    if (precioMax) where.precio.lte = precioMax;
  }

  // Construir orderBy dinámicamente
  const orderBy: any = { createdAt: 'desc' };
  if (ordenar === 'precio') {
    orderBy.precio = 'asc';
  } else if (ordenar === 'nombre') {
    orderBy.nombre = 'asc';
  }

  const [productos, total] = await Promise.all([
    prisma.producto.findMany({
      where,
      orderBy,
      skip,
      take: ITEMS_PER_PAGE,
      include: {
        resenas: {
          where: { estado: 'aprobada' },
        },
      },
    }),
    prisma.producto.count({ where }),
  ]);

  return {
    productos,
    total,
    totalPaginas: Math.ceil(total / ITEMS_PER_PAGE),
    paginaActual: pagina,
  };
}
