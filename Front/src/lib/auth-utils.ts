import { cookies } from 'next/headers';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

export interface UsuarioActual {
  id: number;
  email: string;
  nombre: string;
  esAdmin: boolean;
}

export async function obtenerUsuarioActual(): Promise<UsuarioActual | null> {
  try {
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
    };
  } catch {
    return null;
  }
}
