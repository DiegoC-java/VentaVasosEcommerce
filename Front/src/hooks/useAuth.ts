'use client';

import { useState } from 'react';
import { migrarCarritoAlUsuario, tieneCarritoInvitado } from '@/lib/cartUtils';
import { addToCart, clearServerCart } from '@/services/orderService';

interface UseAuthOptions {
  redirectTo?: string;
}

interface AuthResult {
  exito: boolean;
  usuario?: {
    id: number;
    email: string;
    role: string;
  };
  error?: string;
}

export function useAuth(options: UseAuthOptions = {}) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { redirectTo = '/productos' } = options;

  const syncCartToServer = async (userId: number) => {
    try {
      const mergedCart = migrarCarritoAlUsuario(userId);
      
      if (mergedCart.length > 0) {
        await clearServerCart();
        
        for (const item of mergedCart) {
          const productId = Number(item.id);
          if (Number.isFinite(productId) && productId > 0) {
            await addToCart(productId, item.cantidad, item.precio);
          }
        }
      }
    } catch (err) {
      console.error('Error syncing cart to server:', err);
    }
  };

  const handleAuthResponse = async (resultado: AuthResult) => {
    if (resultado.exito && resultado.usuario) {
      if (tieneCarritoInvitado()) {
        await syncCartToServer(resultado.usuario.id);
      }

      const finalRedirect = resultado.usuario.role === 'ADMIN' && redirectTo === '/productos'
        ? '/admin'
        : redirectTo;

      window.location.href = finalRedirect;
    } else {
      setError(resultado.error || 'Error en la operación');
    }
  };

  const clearError = () => setError('');

  return {
    error,
    loading,
    setError,
    setLoading,
    handleAuthResponse,
    clearError,
  };
}
