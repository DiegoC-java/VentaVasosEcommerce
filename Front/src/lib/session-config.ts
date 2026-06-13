export const AUTH_TOKEN_COOKIE_NAME = 'auth_token';

// 7 días en segundos — igual que JWT_EXPIRES_IN del backend
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export function buildAuthCookie(token: string): string {
  return `${AUTH_TOKEN_COOKIE_NAME}=${token}; path=/; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}`;
}
