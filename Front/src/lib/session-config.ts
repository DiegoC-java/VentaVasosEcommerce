export const AUTH_TOKEN_COOKIE_NAME = 'auth_token';

export function buildAuthCookie(token: string): string {
  // Session cookie: el navegador la elimina al cerrarse.
  return `${AUTH_TOKEN_COOKIE_NAME}=${token}; path=/; SameSite=Lax`;
}
