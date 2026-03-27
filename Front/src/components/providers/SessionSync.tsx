/**
 * SessionSync - Sincroniza la sesión de NextAuth con la cookie tradicional
 * Esto permite que el middleware y el resto del sistema detecten la autenticación de Google
 */

'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { AUTH_TOKEN_COOKIE_NAME, buildAuthCookie } from '@/lib/session-config';

export function SessionSync() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      // Obtener el token del backend desde la sesión
      const backendToken = (session as any).backendToken || (session.user as any).accessToken;
      
      if (backendToken) {
        // Guardar el token en la cookie tradicional para compatibilidad con middleware
        document.cookie = buildAuthCookie(backendToken);
      }
    } else if (status === 'unauthenticated') {
      // Limpiar cookie si no hay sesión
      document.cookie = `${AUTH_TOKEN_COOKIE_NAME}=; path=/; max-age=0`;
    }
  }, [session, status]);

  return null; // Este componente no renderiza nada
}
