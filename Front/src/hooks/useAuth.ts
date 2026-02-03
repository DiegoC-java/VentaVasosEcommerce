'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface UseAuthOptions {
  redirectTo?: string;
}

export function useAuth(options: UseAuthOptions = {}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { redirectTo = '/' } = options;

  const handleAuthResponse = async (resultado: any) => {
    if (resultado.exito) {
      router.push(redirectTo);
      router.refresh();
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
