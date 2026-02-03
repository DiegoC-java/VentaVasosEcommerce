'use server';

import { prisma } from '@/lib/prisma';
import { hashPassword, comparePassword } from '@/lib/password';
import { generarToken } from '@/lib/jwt';
import { verificarRateLimit } from '@/lib/rateLimit';
import { RegisterSchema, LoginSchema } from '@/lib/validations';
import { cookies } from 'next/headers';

export async function register(datos: unknown) {
  try {
    const validado = RegisterSchema.parse(datos);

    // Rate limiting: máx 5 intentos por hora
    const permitido = await verificarRateLimit(`register:${validado.email}`, 5, 3600);
    if (!permitido) {
      return {
        exito: false,
        error: 'Demasiados intentos. Intenta en 1 hora.',
      };
    }

    // Verificar si el usuario ya existe
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email: validado.email },
    });

    if (usuarioExistente) {
      return {
        exito: false,
        error: 'El email ya está registrado',
      };
    }

    // Hash de la contraseña
    const passwordHash = await hashPassword(validado.password);

    // Crear usuario
    const usuario = await prisma.usuario.create({
      data: {
        email: validado.email,
        nombre: validado.nombre,
        passwordHash,
      },
    });

    // Generar token JWT
    const token = generarToken({
      usuarioId: usuario.id,
      email: usuario.email,
      esAdmin: usuario.esAdmin,
    });

    // Guardar token en cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 días
    });

    return {
      exito: true,
      usuario: {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
      },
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
    const permitido = await verificarRateLimit(`login:${validado.email}`, 5, 900);
    if (!permitido) {
      return {
        exito: false,
        error: 'Demasiados intentos. Intenta en 15 minutos.',
      };
    }

    // Buscar usuario
    const usuario = await prisma.usuario.findUnique({
      where: { email: validado.email },
    });

    if (!usuario) {
      return {
        exito: false,
        error: 'Email o contraseña inválidos',
      };
    }

    // Verificar contraseña
    const contraseñaValida = await comparePassword(
      validado.password,
      usuario.passwordHash
    );

    if (!contraseñaValida) {
      return {
        exito: false,
        error: 'Email o contraseña inválidos',
      };
    }

    if (!usuario.activo) {
      return {
        exito: false,
        error: 'La cuenta ha sido desactivada',
      };
    }

    // Generar token JWT
    const token = generarToken({
      usuarioId: usuario.id,
      email: usuario.email,
      esAdmin: usuario.esAdmin,
    });

    // Guardar token en cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 días
    });

    return {
      exito: true,
      usuario: {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        esAdmin: usuario.esAdmin,
      },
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
