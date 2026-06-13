'use client';

import { useState, useEffect } from 'react';
import { getUserFavorites } from '@/services/favoritesService';
import { Product } from '@/services/productService';
import { AddToCartButton } from '@/components/shop/AddToCartButton';
import { FavoriteButton } from '@/components/FavoriteButton';
import Link from 'next/link';

export default function FavoritosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const data = await getUserFavorites();
      setProducts(data);
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoved = (productId: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  if (loading) {
    return (
      <div className="favs-page">
        <div className="favs-hero">
          <h1 className="favs-title">Mis Favoritos</h1>
        </div>
        <div className="favs-loading">
          <div className="favs-spinner" />
          <p>Cargando favoritos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="favs-page">
      <div className="favs-hero">
        <h1 className="favs-title">Mis Favoritos</h1>
        {products.length > 0 && (
          <p className="favs-count">{products.length} producto{products.length !== 1 ? 's' : ''} guardado{products.length !== 1 ? 's' : ''}</p>
        )}
      </div>

      {products.length === 0 ? (
        <div className="favs-empty">
          <p className="favs-empty-title">No tienes productos favoritos</p>
          <p className="favs-empty-sub">
            Agrega productos a tu lista de favoritos para encontrarlos fácilmente
          </p>
          <Link href="/productos" className="favs-empty-btn">
            Explorar Productos
          </Link>
        </div>
      ) : (
        <section className="favs-grid">
          {products.map((product) => (
            <div
              key={product.id}
              className={`product-card${product.stock === 0 ? ' out-of-stock' : ''}`}
            >
              <Link href={`/productos/${product.id}`} className="product-card-clickable-area">
                <div className="product-image-wrapper">
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="product-image"
                    />
                  ) : (
                    <div className="product-image bg-[#F3F4F6] flex items-center justify-center text-xs text-[#9CA3AF] font-medium">
                      Sin imagen
                    </div>
                  )}
                  {product.stock === 0 && (
                    <div className="stock-overlay">
                      <span>Sin stock</span>
                    </div>
                  )}
                </div>
                <div className="product-info">
                  <h3 className="product-name">{product.name}</h3>
                  <p className="product-description">
                    {product.description?.substring(0, 80)}...
                  </p>
                  <div className="product-footer">
                    <span className="price">
                      ${product.base_price_clp.toLocaleString('es-CL')}
                    </span>
                    <span className={product.stock > 0 ? 'stock in-stock' : 'stock no-stock'}>
                      {product.stock > 0 ? `✓ ${product.stock} disponibles` : '✗ Sin stock'}
                    </span>
                  </div>
                  {product.rating && product.rating > 0 && (
                    <p className="reviews">
                      {product.rating.toFixed(1)} / 5 ({product.reviews || 0})
                    </p>
                  )}
                </div>
              </Link>
              <div className="product-card-actions">
                <div className="favs-card-actions">
                  <div className="flex-1 min-w-0">
                    <AddToCartButton
                      id={product.id.toString()}
                      nombre={product.name}
                      precio={product.base_price_clp}
                      imagenUrl={product.images?.[0]}
                      stock={product.stock}
                    />
                  </div>
                  <FavoriteButton
                    productId={product.id}
                    onRemoved={() => handleRemoved(product.id)}
                    className="favs-remove-btn"
                  />
                </div>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
