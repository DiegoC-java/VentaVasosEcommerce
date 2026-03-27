'use server';

// import { verificarRateLimit } from '@/lib/rateLimit'; // DESHABILITADO TEMPORALMENTE
import { RegisterSchema, LoginSchema } from '@/lib/validations';
import { AUTH_TOKEN_COOKIE_NAME, AUTH_TOKEN_MAX_AGE_SECONDS } from '@/lib/session-config';
import { cookies, headers } from 'next/headers';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

function shouldUseSecureCookie(hostHeader: string | null, protoHeader: string | null): boolean {
  const host = (hostHeader || '').toLowerCase();
  const proto = (protoHeader || '').toLowerCase();

  if (proto === 'https') {
    return true;
  }

  // En localhost el browser ignora cookies Secure sobre HTTP.
  const isLocalHost =
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    host.includes('[::1]');

  if (isLocalHost) {
    return false;
  }

  return process.env.NODE_ENV === 'production';
}

export async function register(datos: unknown) {
  try {
    const validado = RegisterSchema.parse(datos);
    const requestHeaders = await headers();
    const secureCookie = shouldUseSecureCookie(
      requestHeaders.get('host'),
      requestHeaders.get('x-forwarded-proto')
    );

    // Llamar al API Gateway para registrar usuario
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: validado.email,
        password: validado.password,
        firstName: validado.nombre.split(' ')[0] || validado.nombre,
        lastName: validado.nombre.split(' ').slice(1).join(' ') || '',
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return {
        exito: false,
        error: data.error?.message || 'Error en el registro',
      };
    }

    // Guardar token en cookie explícitamente (Requerido para Server Actions)
    const cookieStore = await cookies();
    cookieStore.set(AUTH_TOKEN_COOKIE_NAME, data.data.token, {
      httpOnly: false, // Permite lectura desde JavaScript del navegador (apiClient)
      secure: secureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: AUTH_TOKEN_MAX_AGE_SECONDS,
    });

    return {
      exito: true,
      token: data.data.token,
      usuario: data.data.user,
    };
  } catch (error) {
    if (error instanceof Error) {
      return {
        exito: false,
        error: error.message,
      };
    }
    return {
      exito: false,
      error: 'Error en el registro',
    };
  }
}

export async function login(datos: unknown) {
  try {
    const validado = LoginSchema.parse(datos);
    const requestHeaders = await headers();
    const secureCookie = shouldUseSecureCookie(
      requestHeaders.get('host'),
      requestHeaders.get('x-forwarded-proto')
    );

    // Llamar al API Gateway para login
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: validado.email,
        password: validado.password,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return {
        exito: false,
        error: data.error?.message || 'Email o contraseña inválidos',
      };
    }

    // Guardar token en cookie explícitamente (Requerido para Server Actions)
    const cookieStore = await cookies();
    cookieStore.set(AUTH_TOKEN_COOKIE_NAME, data.data.token, {
      httpOnly: false, // Permite lectura desde JavaScript del navegador (apiClient)
      secure: secureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: AUTH_TOKEN_MAX_AGE_SECONDS,
    });

    return {
      exito: true,
      token: data.data.token,
      usuario: data.data.user,
    };
  } catch (error) {
    if (error instanceof Error) {
      return {
        exito: false,
        error: error.message,
      };
    }
    return {
      exito: false,
      error: 'Error en el login',
    };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_TOKEN_COOKIE_NAME);
  return { exito: true };
}
