const DEFAULT_AUTH_TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function parsePositiveInt(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.floor(parsed);
}

const envMaxAge = parsePositiveInt(process.env.NEXT_PUBLIC_AUTH_TOKEN_MAX_AGE_SECONDS);

export const AUTH_TOKEN_COOKIE_NAME = 'auth_token';
export const AUTH_TOKEN_MAX_AGE_SECONDS = envMaxAge ?? DEFAULT_AUTH_TOKEN_MAX_AGE_SECONDS;

export function buildAuthCookie(token: string): string {
  return `${AUTH_TOKEN_COOKIE_NAME}=${token}; path=/; max-age=${AUTH_TOKEN_MAX_AGE_SECONDS}; SameSite=Lax`;
}
