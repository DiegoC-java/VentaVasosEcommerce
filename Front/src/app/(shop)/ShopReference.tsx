import { AddToCartButton } from '@/components/shop/AddToCartButton';
import { FilterSidebar } from '@/components/shop/FilterSidebar';
import { SortForm } from '@/components/shop/SortForm';
import Link from 'next/link';
import { obtenerProductos } from '@/services/productService';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * ShopReference - Enrutador de Tienda
 * Renderiza grid de productos con sidebar de filtros y paginación
 */
export async function ShopReference({ searchParams }: PageProps) {
  const params = await searchParams;
  
  const pagina = parseInt(params.pagina as string) || 1;
  const categoria = params.categoria as string | undefined;
  const precioMin = params.precioMin ? parseFloat(params.precioMin as string) : undefined;
  const precioMax = params.precioMax ? parseFloat(params.precioMax as string) : undefined;
  const ordenar = params.ordenar as string | undefined;
  const busqueda = params.busqueda as string | undefined;
  const soloStock = params.soloStock === 'true';
  const minRating = params.minRating ? parseFloat(params.minRating as string) : undefined;

  const { productos, total, totalPaginas, paginaActual } = await obtenerProductos(
    pagina,
    {
      categoria,
      precioMin,
      precioMax,
      ordenar,
      busqueda,
      soloStock,
      minRating,
    }
  );

  return (
    <div className="page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <h1>chakana<em>glass</em></h1>
            <p className="hero-tagline">Vasos artesanales · Copiapó, Chile</p>
          </div>
          <div className="hero-meta">
            <strong>{total}</strong>
            productos
            <br />en colección
          </div>
        </div>
      </section>

      {/* Search Results Banner */}
      {busqueda && (
        <div className="search-banner">
          <p>
            Resultados para: <strong>"{busqueda}"</strong>
            {' '}({total} producto{total !== 1 ? 's' : ''})
          </p>
          <Link href="/productos" className="clear-search">
            ✕ Limpiar búsqueda
          </Link>
        </div>
      )}

      {/* Layout Principal: Sidebar + Productos */}
      <div className="shop-main-container">
        {/* Sidebar con Filtros */}
        <FilterSidebar />

        {/* Contenido Principal */}
        <div className="shop-content">
          {/* Ordenamiento (encima del grid) */}
          <div className="sort-section">
            <SortForm currentSort={ordenar} />
            <p className="products-count">
              {productos.length === 0
                ? 'No hay productos'
                : `${(paginaActual - 1) * 12 + 1}-${Math.min((paginaActual - 1) * 12 + productos.length, total)} de ${total}`}
            </p>
          </div>

          {/* Grid de Productos */}
          {productos.length === 0 ? (
            <div className="no-productos">
              <p>No se encontraron productos con esos filtros.</p>
              <p className="text-sm text-gray-500">Intenta ajustar tus filtros</p>
            </div>
          ) : (
            <>
              <section className="grid">
                {productos.map((producto) => (
                  <div key={producto.id} className={`product-card${producto.stock === 0 ? ' out-of-stock' : ''}`}>
                    <Link href={`/productos/${producto.id}`} className="product-card-clickable-area">
                      <div className="product-image-wrapper">
                        {producto.images && producto.images[0] && (
                          <img
                            src={producto.images[0]}
                            alt={producto.name}
                            className="product-image"
                          />
                        )}
                        {producto.stock === 0 && (
                          <div className="stock-overlay">
                            <span>Sin stock</span>
                          </div>
                        )}
                      </div>
                      <div className="product-info">
                        <h3 className="product-name">{producto.name}</h3>
                        <p className="product-description">
                          {producto.description?.substring(0, 80)}...
                        </p>
                        <div className="product-footer">
                          <span className="price">
                            ${producto.base_price_clp.toLocaleString('es-CL')}
                          </span>
                          <span className={producto.stock > 0 ? 'stock in-stock' : 'stock no-stock'}>
                            {producto.stock > 0 ? `✓ ${producto.stock} disponibles` : '✗ Sin stock'}
                          </span>
                        </div>
                        {producto.reviews && producto.reviews > 0 && (
                          <p className="reviews">
                            {producto.rating.toFixed(1)} / 5{' '}
                            ({producto.reviews})
                          </p>
                        )}
                      </div>
                    </Link>
                    <div className="product-card-actions">
                      <AddToCartButton
                        id={producto.id}
                        nombre={producto.name}
                        precio={producto.base_price_clp}
                        imagenUrl={producto.images?.[0]}
                        stock={producto.stock}
                      />
                    </div>
                  </div>
                ))}
              </section>

              {/* Paginación */}
              {totalPaginas > 1 && (
                <section className="paginacion">
              {paginaActual > 1 && (
                <Link
                  href={`/productos?pagina=${paginaActual - 1}${
                    categoria ? `&categoria=${categoria}` : ''
                  }${precioMin ? `&precioMin=${precioMin}` : ''}${
                    precioMax ? `&precioMax=${precioMax}` : ''
                  }${ordenar ? `&ordenar=${ordenar}` : ''}${
                    busqueda ? `&busqueda=${busqueda}` : ''
                  }${soloStock ? `&soloStock=true` : ''}${
                    minRating ? `&minRating=${minRating}` : ''
                  }`}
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
                  href={`/productos?pagina=${paginaActual + 1}${
                    categoria ? `&categoria=${categoria}` : ''
                  }${precioMin ? `&precioMin=${precioMin}` : ''}${
                    precioMax ? `&precioMax=${precioMax}` : ''
                  }${ordenar ? `&ordenar=${ordenar}` : ''}${
                    busqueda ? `&busqueda=${busqueda}` : ''
                  }${soloStock ? `&soloStock=true` : ''}${
                    minRating ? `&minRating=${minRating}` : ''
                  }`}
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
      </div>
    </div>
  );
}
