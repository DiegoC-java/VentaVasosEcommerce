import { NextRequest, NextResponse } from 'next/server';
import { AUTH_TOKEN_COOKIE_NAME } from '@/lib/session-config';

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/', request.url));

  // Limpiar cookie JWT del backend
  response.cookies.delete(AUTH_TOKEN_COOKIE_NAME);

  // Limpiar sesiones de NextAuth (Google OAuth y credentials)
  response.cookies.delete('next-auth.session-token');
  response.cookies.delete('__Secure-next-auth.session-token');
  response.cookies.delete('next-auth.csrf-token');
  response.cookies.delete('__Host-next-auth.csrf-token');
  response.cookies.delete('next-auth.callback-url');

  return response;
}
