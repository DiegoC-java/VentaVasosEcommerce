import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';

interface ProductDetailProps {
  params: Promise<{ id: string }>;
}

/**
 * ProductDetailReference - Detalle de Producto
 * Muestra información completa del producto con reseñas
 */
export default async function ProductDetailReference({ params }: ProductDetailProps) {
  const { id } = await params;

  const producto = await prisma.producto.findUnique({
    where: { id },
    include: {
      resenas: {
        where: { estado: 'aprobada' },
      },
    },
  });

  if (!producto || !producto.activo) {
    notFound();
  }

  const promedioCalificacion = producto.resenas.length > 0
    ? (producto.resenas.reduce((sum: number, r) => sum + r.rating, 0) / producto.resenas.length).toFixed(1)
    : 'Sin reseñas';

  return (
    <div className="product-detail-container">
      <Link href="/" className="back-link">← Volver al catálogo</Link>

      <div className="product-detail-content">
        {producto.imagenUrl && (
          <div className="product-image-section">
            <img
              src={producto.imagenUrl}
              alt={producto.nombre}
              className="product-detail-image"
            />
          </div>
        )}

        <div className="product-info-section">
          <h1 className="product-detail-title">{producto.nombre}</h1>

          <div className="product-meta">
            {producto.resenas.length > 0 && (
              <p className="product-rating">
                ⭐ {promedioCalificacion} ({producto.resenas.length} reseñas)
              </p>
            )}
            <p className="product-category">
              Categoría: <strong>{producto.categoria || 'Sin categoría'}</strong>
            </p>
          </div>

          <div className="product-price-section">
            <span className="product-detail-price">
              ${producto.precio.toLocaleString('es-CL')}
            </span>
            <span className={`product-stock ${producto.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
              {producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}
            </span>
          </div>

          <p className="product-detail-description">
            {producto.descripcion || 'Sin descripción disponible'}
          </p>

          <div className="product-actions">
            <button 
              className="add-to-cart-btn"
              disabled={producto.stock === 0}
            >
              {producto.stock > 0 ? 'Agregar al carrito' : 'Agotado'}
            </button>
            <button className="add-to-favorites-btn">❤️ Agregar a favoritos</button>
          </div>
        </div>
      </div>

      {producto.resenas.length > 0 && (
        <div className="reviews-section">
          <h2>Reseñas de clientes</h2>
          <div className="reviews-list">
            {producto.resenas.map((resena) => (
              <div key={resena.id} className="review-item">
                <div className="review-header">
                  <span className="review-rating">{'⭐'.repeat(resena.rating)}</span>
                  <span className="review-author">{resena.titulo || 'Reseña'}</span>
                </div>
                <p className="review-comment">{resena.contenido || 'Sin comentario'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
