/**
 * SessionProvider para NextAuth
 * Wrapper para manejar sesiones de Google OAuth y auth tradicional
 */

'use client';

import { SessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';
import { SessionSync } from './SessionSync';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  return (
    <SessionProvider>
      <SessionSync />
      {children}
    </SessionProvider>
  );
}
