'use server';

// import { verificarRateLimit } from '@/lib/rateLimit'; // DESHABILITADO TEMPORALMENTE
import { RegisterSchema, LoginSchema } from '@/lib/validations';
import { cookies } from 'next/headers';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

export async function register(datos: unknown) {
  try {
    const validado = RegisterSchema.parse(datos);

    // Rate limiting: máx 5 intentos por hora
    // TEMPORALMENTE DESHABILITADO - TODO: Arreglar Redis
    // const permitido = await verificarRateLimit(`register:${validado.email}`, 5, 3600);
    // if (!permitido) {
    //   return {
    //     exito: false,
    //     error: 'Demasiados intentos. Intenta en 1 hora.',
    //   };
    // }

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

    // Guardar token en cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', data.data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 días
    });

    return {
      exito: true,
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

    // Rate limiting: máx 5 intentos por 15 minutos
    // TEMPORALMENTE DESHABILITADO - TODO: Arreglar Redis
    // const permitido = await verificarRateLimit(`login:${validado.email}`, 5, 900);
    // if (!permitido) {
    //   return {
    //     exito: false,
    //     error: 'Demasiados intentos. Intenta en 15 minutos.',
    //   };
    // }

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

    // Guardar token en cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', data.data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 días
    });

    return {
      exito: true,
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
  cookieStore.delete('auth_token');
  return { exito: true };
}
