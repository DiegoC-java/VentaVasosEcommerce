import { cookies } from 'next/headers';
import { verificarToken, TokenPayload } from '@/lib/jwt';

export async function obtenerUsuarioActual(): Promise<TokenPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (!token) {
      return null;
    }

    const payload = verificarToken(token);
    return payload;
  } catch {
    return null;
  }
}
