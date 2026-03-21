import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/register',
  '/productos',
  '/api/logout',
];

const PROTECTED_ROUTES = [
  '/mi-cuenta',
  '/carrito',
  '/checkout',
];

const ADMIN_ROUTES = [
  '/admin',
];

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.includes(pathname)) return true;
  if (pathname.startsWith('/productos/')) return true;
  if (pathname.startsWith('/_next')) return true;
  if (pathname.startsWith('/api/')) return true;
  if (pathname.match(/\.(ico|png|jpg|jpeg|svg|css|js|woff|woff2)$/)) return true;
  return false;
}

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(route => pathname.startsWith(route));
}

function isAdminRoute(pathname: string): boolean {
  return ADMIN_ROUTES.some(route => pathname.startsWith(route));
}

function decodeJwtPayload(token: string): { user_id?: number; email?: string; role?: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded = atob(padded);
    
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  
  const exp = (payload as any).exp;
  if (!exp) return false;
  
  return Date.now() >= exp * 1000;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get('auth_token')?.value;

  if (!token || isTokenExpired(token)) {
    if (isProtectedRoute(pathname) || isAdminRoute(pathname)) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      
      const response = NextResponse.redirect(loginUrl);
      if (token && isTokenExpired(token)) {
        response.cookies.delete('auth_token');
      }
      return response;
    }
    return NextResponse.next();
  }

  const payload = decodeJwtPayload(token);
  
  if (isAdminRoute(pathname)) {
    if (payload?.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/mi-cuenta', request.url));
    }
  }

  if (pathname === '/login' || pathname === '/register') {
    const redirect = payload?.role === 'ADMIN' ? '/admin' : '/mi-cuenta';
    return NextResponse.redirect(new URL(redirect, request.url));
  }

  const requestHeaders = new Headers(request.headers);
  if (payload?.user_id) {
    requestHeaders.set('x-user-id', String(payload.user_id));
  }
  if (payload?.email) {
    requestHeaders.set('x-user-email', payload.email);
  }
  if (payload?.role) {
    requestHeaders.set('x-user-role', payload.role);
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
