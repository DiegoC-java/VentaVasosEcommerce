'use client';

import { useState } from 'react';

interface UseAuthOptions {
  redirectTo?: string;
}

export function useAuth(options: UseAuthOptions = {}) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { redirectTo = '/' } = options;

  const handleAuthResponse = async (resultado: any) => {
    if (resultado.exito) {
      // Si el usuario es admin y no se especificó un redirect, ir al panel admin
      const finalRedirect = resultado.usuario?.role === 'ADMIN' && redirectTo === '/'
        ? '/admin'
        : redirectTo;
      // Hard redirect to ensure cookies are read server-side before rendering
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
