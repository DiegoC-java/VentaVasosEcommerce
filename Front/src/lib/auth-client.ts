/**
 * Utilidades para manejo de autenticación en el cliente
 */

/**
 * Obtiene el token JWT de las cookies del navegador
 * Centraliza la lógica que antes estaba duplicada en varios archivos
 */
export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  
  const cookies = document.cookie.split(';');
  const authCookie = cookies.find(c => c.trim().startsWith('auth_token='));
  
  if (!authCookie) return null;
  
  return authCookie.split('=')[1];
}

function getAuthTokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
}

/**
 * Obtiene token para llamadas API en cliente.
 * Prioriza cookie tradicional y hace fallback a sesion de NextAuth.
 */
export async function getApiAuthToken(): Promise<string | null> {
  const cookieToken = getAuthToken();
  if (cookieToken) return cookieToken;

  const storageToken = getAuthTokenFromStorage();
  if (storageToken) {
    document.cookie = `auth_token=${storageToken}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
    return storageToken;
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

    // Mantener compatibilidad con el resto del cliente que lee auth_token.
    document.cookie = `auth_token=${sessionToken}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;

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
  document.cookie = 'auth_token=; Max-Age=0; path=/;';

  try {
    localStorage.removeItem('auth_token');
  } catch {
    // Ignorar errores de storage en contextos restringidos
  }
}
