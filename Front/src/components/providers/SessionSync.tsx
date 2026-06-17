/**
 * SessionSync - Sincroniza la sesión de NextAuth con la cookie tradicional
 * Esto permite que el middleware y el resto del sistema detecten la autenticación de Google
 */

'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { buildAuthCookie } from '@/lib/session-config';
import { getAuthToken } from '@/lib/auth-client';

export function SessionSync() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      document.cookie = `auth_token=; Max-Age=0; path=/;`;
      return;
    }

    if (status === 'authenticated' && session?.user) {
      const backendToken = (session as any).backendToken || (session.user as any).accessToken;
      if (backendToken) {
        const alreadyHadToken = getAuthToken() !== null;
        document.cookie = buildAuthCookie(backendToken);
        // Si la cookie no existía, refrescar Server Components para que
        // re-rendericen con el usuario autenticado (ej: después de Google OAuth)
        if (!alreadyHadToken) {
          router.refresh();
        }
      }
    }
  }, [session, status, router]);

  return null;
}
