'use client';

import { useState, useEffect } from 'react';
import { addToFavorites, removeFromFavorites, checkIsFavorite } from '@/services/favoritesService';
import { isAuthenticated } from '@/lib/auth-client';

interface FavoriteButtonProps {
  productId: number;
  className?: string;
  onRemoved?: () => void;
}

export function FavoriteButton({ productId, className = '', onRemoved }: FavoriteButtonProps) {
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
        onRemoved?.();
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

  if (!isAuth) return null;

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded transition disabled:opacity-50 disabled:cursor-not-allowed ${
        isFavorite
          ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
          : 'bg-white text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB]'
      } ${className}`}
    >
      <span className="text-sm font-medium">
        {loading ? 'Cargando...' : isFavorite ? 'En favoritos' : 'Agregar a favoritos'}
      </span>
    </button>
  );
}
