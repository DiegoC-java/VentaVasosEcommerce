/**
 * SessionSync - Sincroniza la sesión de NextAuth con la cookie tradicional
 * Esto permite que el middleware y el resto del sistema detecten la autenticación de Google
 */

'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';

export function SessionSync() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      // Obtener el token del backend desde la sesión
      const backendToken = (session as any).backendToken || (session.user as any).accessToken;
      
      if (backendToken) {
        // Guardar el token en la cookie tradicional para compatibilidad con middleware
        document.cookie = `auth_token=${backendToken}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
      }
    } else if (status === 'unauthenticated') {
      // Limpiar cookie si no hay sesión
      document.cookie = 'auth_token=; path=/; max-age=0';
    }
  }, [session, status]);

  return null; // Este componente no renderiza nada
}
