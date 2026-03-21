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
}
