import { AddToCartButton } from '@/components/shop/AddToCartButton';
import Link from 'next/link';
import { obtenerProductos } from '@/services/productService';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * ShopReference - Enrutador de Tienda
 * Renderiza grid de productos con filtros y paginación
 */
export async function ShopReference({ searchParams }: PageProps) {
  const params = await searchParams;
  
  const pagina = parseInt(params.pagina as string) || 1;
  const categoria = params.categoria as string | undefined;
  const precioMin = params.precioMin ? parseFloat(params.precioMin as string) : undefined;
  const precioMax = params.precioMax ? parseFloat(params.precioMax as string) : undefined;
  const ordenar = params.ordenar as string | undefined;

  const { productos, totalPaginas, paginaActual } = await obtenerProductos(
    pagina,
    {
      categoria,
      precioMin,
      precioMax,
      ordenar,
    }
  );

  return (
    <div className="page">
      <section className="hero">
        <h1>🥤 Vasos Copiapó</h1>
        <p>
          Los mejores vasos de calidad para todas tus ocasiones
        </p>
      </section>

      <section className="filtros">
        <form className="form-filtros">
          <input
            type="text"
            name="categoria"
            placeholder="Categoría"
            defaultValue={categoria || ''}
            className="input"
          />
          <input
            type="number"
            name="precioMin"
            placeholder="Precio mínimo"
            defaultValue={precioMin || ''}
            className="input"
          />
          <input
            type="number"
            name="precioMax"
            placeholder="Precio máximo"
            defaultValue={precioMax || ''}
            className="input"
          />
          
          <label htmlFor="ordenar" className="hidden-label">Ordenar por</label>
          <select id="ordenar" name="ordenar" defaultValue={ordenar || ''} className="select">
            <option value="">Ordenar por</option>
            <option value="reciente">Más reciente</option>
            <option value="precio">Menor precio</option>
            <option value="nombre">Nombre</option>
          </select>
          <button type="submit" className="btn-filter">
            Filtrar
          </button>
        </form>
      </section>

      {productos.length === 0 ? (
        <div className="no-productos">
          <p>No se encontraron productos con esos filtros.</p>
        </div>
      ) : (
        <>
          <section className="grid">
            {productos.map((producto) => (
              <div key={producto.id} className="product-card">
                {producto.imagenUrl && (
                  <img
                    src={producto.imagenUrl}
                    alt={producto.nombre}
                    className="product-image"
                  />
                )}
                <div className="product-info">
                  <h3 className="product-name">{producto.nombre}</h3>
                  <p className="product-description">
                    {producto.descripcion?.substring(0, 80)}...
                  </p>
                  <div className="product-footer">
                    <span className="price">${producto.precio.toLocaleString('es-CL')}</span>
                    <span className="stock">
                      {producto.stock > 0 ? '✓ En stock' : '✗ Sin stock'}
                    </span>
                  </div>
                  {producto.resenas.length > 0 && (
                    <p className="reviews">
                      ⭐ {(producto.resenas.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / producto.resenas.length).toFixed(1)} ({producto.resenas.length})
                    </p>
                  )}
                  <AddToCartButton
                    id={producto.id}
                    nombre={producto.nombre}
                    precio={producto.precio}
                    imagenUrl={producto.imagenUrl}
                    stock={producto.stock}
                  />
                  <Link
                    href={`/productos/${producto.id}`}
                    className="btn-detalles"
                  >
                    Ver detalles
                  </Link>
                </div>
              </div>
            ))}
          </section>

          {totalPaginas > 1 && (
            <section className="paginacion">
              {paginaActual > 1 && (
                <Link
                  href={`/?pagina=${paginaActual - 1}${categoria ? `&categoria=${categoria}` : ''}`}
                  className="btn-pagina"
                >
                  ← Anterior
                </Link>
              )}
              <span className="pagina-info">
                Página {paginaActual} de {totalPaginas}
              </span>
              {paginaActual < totalPaginas && (
                <Link
                  href={`/?pagina=${paginaActual + 1}${categoria ? `&categoria=${categoria}` : ''}`}
                  className="btn-pagina"
                >
                  Siguiente →
                </Link>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
