'use client';

import { useState, useEffect } from 'react';
import { addToFavorites, removeFromFavorites, checkIsFavorite } from '@/services/favoritesService';
import { isAuthenticated } from '@/lib/auth-client';

interface FavoriteButtonProps {
  productId: number;
  className?: string;
  showLabel?: boolean;
}

export function FavoriteButton({ productId, className = '', showLabel = true }: FavoriteButtonProps) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isAuth, setIsAuth] = useState(false);

  useEffect(() => {
    setIsAuth(isAuthenticated());
  }, []);

  useEffect(() => {
    if (isAuth) {
      loadFavoriteStatus();
    }
  }, [isAuth, productId]);

  const loadFavoriteStatus = async () => {
    try {
      const status = await checkIsFavorite(productId);
      setIsFavorite(status);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    }
  };

  const handleToggle = async () => {
    if (!isAuth) {
      alert('Debes iniciar sesión para agregar favoritos');
      window.location.href = '/login';
      return;
    }

    setLoading(true);
    try {
      if (isFavorite) {
        await removeFromFavorites(productId);
        setIsFavorite(false);
      } else {
        await addToFavorites(productId);
        setIsFavorite(true);
      }
    } catch (error: any) {
      console.error('Error toggling favorite:', error);
      alert(error.message || 'Error al actualizar favoritos');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuth) {
    return null;
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${
        isFavorite 
          ? 'bg-red-100 text-red-700 hover:bg-red-200' 
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      } ${className}`}
    >
      <span className="text-xl">{isFavorite ? '❤️' : '🤍'}</span>
      {showLabel && (
        <span className="text-sm font-medium">
          {loading ? 'Cargando...' : isFavorite ? 'En favoritos' : 'Agregar a favoritos'}
        </span>
      )}
    </button>
  );
}
