import { notFound } from 'next/navigation';
import Link from 'next/link';
import Footer from '@/components/Footer';
import { ReviewSection } from '@/components/ReviewSection';
import { FavoriteButton } from '@/components/FavoriteButton';
import { AddToCartButton } from '@/components/shop/AddToCartButton';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

interface ProductDetailProps {
  params: Promise<{ id: string }>;
}

function formatMaterialLabel(material?: string) {
  if (!material) return 'Sin especificar';

  return material
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getProductPrice(producto: any) {
  return Number(producto?.base_price_clp ?? producto?.basePriceClp ?? 0);
}

function getProductCapacity(producto: any) {
  return Number(producto?.capacity ?? producto?.capacity_ml ?? 0);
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
  const productPrice = getProductPrice(producto);
  const productCapacity = getProductCapacity(producto);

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
                {producto.rating.toString()} / 5 ({producto.reviews} reseñas)
              </p>
              <p className="product-category">
                Material: <strong>{formatMaterialLabel(producto.material)}</strong>
              </p>
              {productCapacity > 0 && (
                <p className="product-capacity">
                  Capacidad: <strong>{productCapacity}ml</strong>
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
                ${productPrice.toLocaleString('es-CL')}
              </span>
              <span className={`product-stock ${producto.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                {producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}
              </span>
            </div>

            <p className="product-detail-description">
              {producto.description || 'Sin descripción disponible'}
            </p>

            {(producto.weight || producto.height || producto.width || producto.length) && (
              <div style={{ marginBottom: '16px', color: '#334155', fontSize: '14px' }}>
                <p style={{ marginBottom: '8px', fontWeight: 600 }}>Especificaciones:</p>
                {producto.weight && <p style={{ margin: '0 0 4px 0' }}>Peso: <strong>{producto.weight} g</strong></p>}
                {producto.height && <p style={{ margin: '0 0 4px 0' }}>Altura: <strong>{producto.height} cm</strong></p>}
                {(producto.height || producto.width || producto.length) && (
                  <p style={{ margin: 0 }}>
                    Medidas: <strong>{producto.height || '-'} x {producto.width || '-'} x {producto.length || '-'} cm</strong>
                  </p>
                )}
              </div>
            )}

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
          </div>
        </div>

        {/* Sección de Reviews */}
        <div className="mt-12">
          <ReviewSection
            productId={productId}
          />
        </div>
      </div>
      <Footer />
    </>
  );
}
