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

export default async function ProductDetailReference({ params }: ProductDetailProps) {
  const { id } = await params;
  const productId = parseInt(id, 10);

  if (isNaN(productId)) notFound();

  const response = await fetch(`${API_URL}/products/${productId}`);
  if (!response.ok) notFound();

  const data = await response.json();
  if (!data.success) notFound();

  const producto = data.data;
  const productPrice = getProductPrice(producto);
  const productCapacity = getProductCapacity(producto);

  if (!producto || producto.stock === 0) notFound();

  const hasImage = producto.images && producto.images[0];

  return (
    <>
      <div className="product-detail-container">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-[#9CA3AF] mb-6">
          <Link href="/productos" className="hover:text-[#111827] transition-colors no-underline">Productos</Link>
          <span>/</span>
          <span className="text-[#374151] font-medium truncate max-w-[200px]">{producto.name}</span>
        </nav>

        {/* Main Card */}
        <div className="product-detail-content">
          {/* Image */}
          <div className="product-image-section">
            {hasImage ? (
              <img
                src={producto.images[0]}
                alt={producto.name}
                className="product-detail-image"
              />
            ) : (
              <div className="w-full aspect-square max-w-md flex flex-col items-center justify-center bg-[#F3F4F6] rounded border border-[#E5E7EB] text-[#9CA3AF]">
                <div className="w-16 h-16 mb-3 opacity-30">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <path d="M21 15l-5-5L5 21"/>
                  </svg>
                </div>
                <span className="text-sm">Sin imagen</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="product-info-section">
            <h1 className="product-detail-title">{producto.name}</h1>

            {/* Rating */}
            {producto.reviews > 0 && (
              <div className="flex items-center gap-2 mb-4">
                <span className="text-sm font-semibold text-[#111827]">{producto.rating.toFixed(1)}</span>
                <div className="flex gap-0.5">
                  {[1,2,3,4,5].map((star) => (
                    <span
                      key={star}
                      className={`text-sm ${star <= Math.round(producto.rating) ? 'text-[#FACC15]' : 'text-[#D1D5DB]'}`}
                    >
                      ★
                    </span>
                  ))}
                </div>
                <span className="text-sm text-[#6B7280]">({producto.reviews} reseñas)</span>
              </div>
            )}

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-5">
              {producto.material && (
                <span className="px-3 py-1 bg-[#F3F4F6] text-[#374151] text-xs font-medium rounded">
                  {formatMaterialLabel(producto.material)}
                </span>
              )}
              {productCapacity > 0 && (
                <span className="px-3 py-1 bg-[#F3F4F6] text-[#374151] text-xs font-medium rounded">
                  {productCapacity} ml
                </span>
              )}
              {producto.color && (
                <span className="px-3 py-1 bg-[#F3F4F6] text-[#374151] text-xs font-medium rounded capitalize">
                  {producto.color}
                </span>
              )}
            </div>

            {/* Price + Stock */}
            <div className="flex items-end gap-4 py-5 border-t border-b border-[#E5E7EB] mb-5">
              <span className="product-detail-price">${productPrice.toLocaleString('es-CL')}</span>
              <span className={`product-stock mb-1 ${producto.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                {producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}
              </span>
            </div>

            {/* Description */}
            {producto.description && (
              <p className="product-detail-description">{producto.description}</p>
            )}

            {/* Specs */}
            {(producto.weight || producto.height || producto.width || producto.length) && (
              <div className="mb-5 p-4 bg-[#F9FAFB] rounded border border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Especificaciones</p>
                <div className="grid grid-cols-2 gap-1 text-sm text-[#374151]">
                  {producto.weight && (
                    <span>Peso: <strong>{producto.weight} g</strong></span>
                  )}
                  {producto.height && (
                    <span>Altura: <strong>{producto.height} cm</strong></span>
                  )}
                  {(producto.width || producto.length) && (
                    <span className="col-span-2">
                      Medidas: <strong>{producto.height || '-'} × {producto.width || '-'} × {producto.length || '-'} cm</strong>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="product-actions">
              <AddToCartButton
                id={producto.id}
                nombre={producto.name}
                precio={producto.base_price_clp}
                imagenUrl={producto.images?.[0]}
                stock={producto.stock}
                className="detail-add-to-cart-btn"
              />
              <FavoriteButton productId={productId} />
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="mt-10">
          <ReviewSection productId={productId} />
        </div>
      </div>
      <Footer />
    </>
  );
}
