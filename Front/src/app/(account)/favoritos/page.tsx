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

  if (loading) {
    return (
      <div className="mi-cuenta-container">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
          <p className="mt-4 text-gray-600">Cargando favoritos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mi-cuenta-container">
      <h1 className="title">❤️ Mis Favoritos</h1>

      {products.length === 0 ? (
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">🤍</div>
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            No tienes productos favoritos
          </h2>
          <p className="text-gray-500 mb-6">
            Agrega productos a tu lista de favoritos para encontrarlos fácilmente más tarde
          </p>
          <Link 
            href="/productos"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            🛍️ Explorar Productos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="card p-0 overflow-hidden hover:shadow-xl transition">
              <Link href={`/productos/${product.id}`}>
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 bg-gray-200 flex items-center justify-center text-4xl">
                    📦
                  </div>
                )}
              </Link>
              
              <div className="p-4">
                <Link href={`/productos/${product.id}`}>
                  <h3 className="font-semibold text-lg text-gray-800 mb-2 hover:text-blue-600">
                    {product.name}
                  </h3>
                </Link>
                
                <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                  {product.description || 'Sin descripción'}
                </p>

                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl font-bold text-blue-600">
                    ${product.base_price_clp.toLocaleString('es-CL')}
                  </span>
                  <span className={`text-sm px-2 py-1 rounded ${
                    product.stock > 0 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {product.stock > 0 ? `${product.stock} disponibles` : 'Sin stock'}
                  </span>
                </div>

                {product.rating && product.rating > 0 && (
                  <div className="flex items-center gap-2 mb-3 text-sm text-gray-600">
                    <span>⭐ {product.rating.toFixed(1)}</span>
                    <span>({product.reviews || 0} reseñas)</span>
                  </div>
                )}

                <div className="flex gap-2">
                  <AddToCartButton
                    id={product.id.toString()}
                    nombre={product.name}
                    precio={product.base_price_clp}
                    imagenUrl={product.images?.[0]}
                    stock={product.stock}
                  />
                  <FavoriteButton 
                    productId={product.id} 
                    className="flex-shrink-0"
                    showLabel={false}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
