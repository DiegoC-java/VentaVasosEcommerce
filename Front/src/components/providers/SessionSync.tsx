/**
 * SessionSync - Sincroniza la sesión de NextAuth con la cookie tradicional
 * Esto permite que el middleware y el resto del sistema detecten la autenticación de Google
 */

'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { buildAuthCookie } from '@/lib/session-config';

export function SessionSync() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'unauthenticated') {
      // Limpiar cookie si NextAuth invalida la sesión (ej: después de logout)
      document.cookie = `auth_token=; Max-Age=0; path=/;`;
      return;
    }

    if (status === 'authenticated' && session?.user) {
      const backendToken = (session as any).backendToken || (session.user as any).accessToken;
      if (backendToken) {
        document.cookie = buildAuthCookie(backendToken);
      }
    }
  }, [session, status]);

  return null; // Este componente no renderiza nada
}
