import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from './auth';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

export interface UsuarioActual {
  id: number;
  email: string;
  nombre: string;
  esAdmin: boolean;
  profilePicture?: string;
}

export async function obtenerUsuarioActual(): Promise<UsuarioActual | null> {
  try {
    // Primero intentar obtener sesión de NextAuth (Google OAuth)
    const session = await getServerSession(authOptions);
    
    if (session?.user) {
      return {
        id: parseInt(session.user.id),
        email: session.user.email || '',
        nombre: session.user.name || session.user.email || 'Usuario',
        esAdmin: session.user.role === 'ADMIN',
        profilePicture: session.user.image || undefined,
      };
    }

    // Si no hay sesión de NextAuth, intentar con cookie tradicional
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (!token) {
      return null;
    }

    // Verificar el token con el API Gateway
    const response = await fetch(`${API_URL}/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    if (!data.success) {
      return null;
    }

    const user = data.data;
    return {
      id: user.id,
      email: user.email,
      nombre: `${user.firstName} ${user.lastName}`,
      esAdmin: user.role === 'ADMIN',
      profilePicture: user.profilePicture || undefined,
    };
  } catch (error) {
    console.error('Error in obtenerUsuarioActual:', error);
    return null;
  }
}
