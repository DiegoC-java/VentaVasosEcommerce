'use server';

// import { verificarRateLimit } from '@/lib/rateLimit'; // DESHABILITADO TEMPORALMENTE
import { RegisterSchema, LoginSchema } from '@/lib/validations';
import { cookies } from 'next/headers';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

export async function register(datos: unknown) {
  try {
    const validado = RegisterSchema.parse(datos);

    // Llamar al API Gateway para registrar usuario
    // El backend enviará Set-Cookie header y el navegador guardará la cookie automáticamente
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // Importante: permite que el navegador guarde cookies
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

    // El backend ya estableció la cookie con Set-Cookie header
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

    // Llamar al API Gateway para login
    // El backend enviará Set-Cookie header y el navegador guardará la cookie automáticamente
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // Importante: permite que el navegador guarde cookies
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

    // El backend ya estableció la cookie con Set-Cookie header
    // No necesitamos hacer nada más aquí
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
  // Server-side: eliminar la cookie de sesión
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');
  return { exito: true };
}
