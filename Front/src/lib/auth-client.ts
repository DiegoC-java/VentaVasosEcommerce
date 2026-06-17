/**
 * Utilidades para manejo de autenticación en el cliente
 */

import {
  AUTH_TOKEN_COOKIE_NAME,
  buildAuthCookie,
} from './session-config';

/**
 * Obtiene el token JWT de las cookies del navegador
 * Centraliza la lógica que antes estaba duplicada en varios archivos
 */
export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  
  const cookies = document.cookie.split(';');
  const authCookie = cookies.find(c => c.trim().startsWith(`${AUTH_TOKEN_COOKIE_NAME}=`));

  if (!authCookie) return null;

  return authCookie.trim().split('=').slice(1).join('=');
}

function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const decoded = atob(padded);
    const parsed = JSON.parse(decoded) as { exp?: number };

    if (typeof parsed.exp !== 'number') return null;
    return parsed.exp;
  } catch {
    return null;
  }
}

function isJwtExpired(token: string): boolean {
  const exp = decodeJwtExp(token);
  if (!exp) return false;
  return Date.now() >= exp * 1000;
}

/**
 * Obtiene token para llamadas API en cliente.
 * Prioriza cookie tradicional y hace fallback a sesion de NextAuth.
 */
export async function getApiAuthToken(): Promise<string | null> {
  const cookieToken = getAuthToken();
  if (cookieToken) {
    if (isJwtExpired(cookieToken)) {
      clearAuthToken();
      return null;
    }
    return cookieToken;
  }

  if (typeof window === 'undefined') return null;

  try {
    const response = await fetch('/api/auth/session', {
      credentials: 'include',
    });

    if (!response.ok) return null;

    const session = await response.json();
    const sessionToken: string | undefined =
      session?.backendToken || session?.user?.accessToken;

    if (!sessionToken) return null;
    if (isJwtExpired(sessionToken)) {
      clearAuthToken();
      return null;
    }

    // Mantener compatibilidad con el resto del cliente que lee auth_token.
    document.cookie = buildAuthCookie(sessionToken);

    return sessionToken;
  } catch {
    return null;
  }
}

/**
 * Verifica si el usuario está autenticado
 */
export function isAuthenticated(): boolean {
  return getAuthToken() !== null;
}

/**
 * Limpia el token de autenticación
 */
export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  document.cookie = `${AUTH_TOKEN_COOKIE_NAME}=; Max-Age=0; path=/;`;
}
