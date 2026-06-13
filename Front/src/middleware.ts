import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/register',
  '/productos',
  '/cupones',
  '/contacto',
  '/recuperar-password',
  '/reset-password',
  '/verify-email',
  '/api/logout',
];

const PROTECTED_ROUTES = [
  '/mi-cuenta',
  '/carrito',
  '/checkout',
  '/favoritos',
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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Dejar pasar assets y APIs sin validacion de sesion.
  if (pathname.startsWith('/_next') || pathname.startsWith('/api/') || pathname.match(/\.(ico|png|jpg|jpeg|svg|css|js|woff|woff2)$/)) {
    return NextResponse.next();
  }

  // Verificar sesión de NextAuth primero (Google OAuth)
  const nextAuthToken = await getToken({ 
    req: request, 
    secret: process.env.NEXTAUTH_SECRET 
  });

  // Verificar cookie tradicional
  const authToken = request.cookies.get('auth_token')?.value;

  // En login/register/recuperar-password: si ya hay sesion valida, redirigir
  if (pathname === '/login' || pathname === '/register' || pathname === '/recuperar-password') {
    if (nextAuthToken || (authToken && !isTokenExpired(authToken))) {
      let userRole = 'CUSTOMER';

      if (nextAuthToken) {
        userRole = (nextAuthToken.role as string) || 'CUSTOMER';
      } else if (authToken) {
        const payload = decodeJwtPayload(authToken);
        if (payload?.role) {
          userRole = payload.role;
        }
      }

      const redirect = userRole === 'ADMIN' ? '/admin' : '/productos';
      return NextResponse.redirect(new URL(redirect, request.url));
    }

    return NextResponse.next();
  }

  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  // Si no hay ningún tipo de autenticación
  if (!nextAuthToken && (!authToken || isTokenExpired(authToken))) {
    if (isProtectedRoute(pathname) || isAdminRoute(pathname)) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      
      const response = NextResponse.redirect(loginUrl);
      if (authToken && isTokenExpired(authToken)) {
        response.cookies.delete('auth_token');
      }
      return response;
    }
    return NextResponse.next();
  }

  // Determinar el rol del usuario
  let userRole = 'CUSTOMER';
  let userId: number | null = null;
  let userEmail: string | null = null;

  if (nextAuthToken) {
    // Usar datos de NextAuth
    userRole = (nextAuthToken.role as string) || 'CUSTOMER';
    userId = parseInt(nextAuthToken.id as string);
    userEmail = nextAuthToken.email as string;
  } else if (authToken) {
    // Usar datos del JWT tradicional
    const payload = decodeJwtPayload(authToken);
    if (payload) {
      userRole = payload.role || 'CUSTOMER';
      userId = payload.user_id || null;
      userEmail = payload.email || null;
    }
  }

  // Verificar acceso a rutas de admin
  if (isAdminRoute(pathname)) {
    if (userRole !== 'ADMIN') {
      return NextResponse.redirect(new URL('/mi-cuenta', request.url));
    }
  }

  // Agregar headers con info del usuario
  const requestHeaders = new Headers(request.headers);
  if (userId) {
    requestHeaders.set('x-user-id', String(userId));
  }
  if (userEmail) {
    requestHeaders.set('x-user-email', userEmail);
  }
  if (userRole) {
    requestHeaders.set('x-user-role', userRole);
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
