import { notFound } from 'next/navigation';
import Link from 'next/link';
import Footer from '@/components/Footer';
import ReviewForm from '@/components/shop/ReviewForm';
import { FavoriteButton } from '@/components/FavoriteButton';
import { AddToCartButton } from '@/components/shop/AddToCartButton';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

interface ProductDetailProps {
  params: Promise<{ id: string }>;
}

/**
 * ProductDetailReference - Detalle de Producto
 * Muestra información completa del producto con reseñas
 */
export default async function ProductDetailReference({ params }: ProductDetailProps) {
  const { id } = await params;
  const productId = parseInt(id, 10);

  if (isNaN(productId)) {
    notFound();
  }

  // Llamar al catalog-service a través del API Gateway
  const response = await fetch(`${API_URL}/products/${productId}`);
  
  if (!response.ok) {
    notFound();
  }

  const data = await response.json();
  
  if (!data.success) {
    notFound();
  }

  const producto = data.data;

  let productReviews: Array<{
    id: number;
    rating: number;
    comment: string;
    reviewer_name: string;
    created_at: string;
  }> = [];

  try {
    const reviewsResponse = await fetch(`${API_URL}/products/${productId}/reviews?limit=10`);
    if (reviewsResponse.ok) {
      const reviewsData = await reviewsResponse.json();
      if (reviewsData?.success && Array.isArray(reviewsData.data)) {
        productReviews = reviewsData.data;
      }
    }
  } catch {
    productReviews = [];
  }

  if (!producto || producto.stock === 0) {
    notFound();
  }

  return (
    <>
      <div className="product-detail-container">
        <Link href="/" className="back-link">← Volver al catálogo</Link>

        <div className="product-detail-content">
          {producto.images && producto.images[0] && (
            <div className="product-image-section">
              <img
                src={producto.images[0]}
                alt={producto.name}
                className="product-detail-image"
              />
            </div>
          )}

          <div className="product-info-section">
            <h1 className="product-detail-title">{producto.name}</h1>

            <div className="product-meta">
              <p className="product-rating">
                ⭐ {producto.rating.toString()} ({producto.reviews} reseñas)
              </p>
              <p className="product-category">
                Material: <strong>{producto.material || 'Sin especificar'}</strong>
              </p>
              {producto.capacity && (
                <p className="product-capacity">
                  Capacidad: <strong>{producto.capacity}ml</strong>
                </p>
              )}
              {producto.color && (
                <p className="product-color">
                  Color: <strong>{producto.color}</strong>
                </p>
              )}
            </div>

            <div className="product-price-section">
              <span className="product-detail-price">
                ${Number(producto.basePriceClp).toLocaleString('es-CL')}
              </span>
              <span className={`product-stock ${producto.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                {producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}
              </span>
            </div>

            <p className="product-detail-description">
              {producto.description || 'Sin descripción disponible'}
            </p>

            <div className="product-actions">
              <AddToCartButton
                id={producto.id}
                nombre={producto.name}
                precio={producto.base_price_clp}
                imagenUrl={producto.images?.[0]}
                stock={producto.stock}
              />
              <FavoriteButton productId={productId} />
            </div>

            <div className="reviews-section">
              <h2>Reseñas recientes</h2>
              {productReviews.length === 0 ? (
                <p className="review-comment">Aún no hay reseñas para este producto.</p>
              ) : (
                <div className="reviews-list">
                  {productReviews.map((review) => (
                    <div key={review.id} className="review-item">
                      <div className="review-header">
                        <span className="review-author">{review.reviewer_name?.trim() || 'Cliente'}</span>
                        <span className="review-rating">{'⭐'.repeat(Math.max(1, Math.min(5, review.rating)))}</span>
                      </div>
                      <p className="review-comment">{review.comment || 'Sin comentario'}</p>
                    </div>
                  ))}
                </div>
              )}

              <ReviewForm productId={productId} />
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
