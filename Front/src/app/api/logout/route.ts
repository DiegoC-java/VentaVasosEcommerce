import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AUTH_TOKEN_COOKIE_NAME } from '@/lib/session-config';

export async function GET() {
  const cookieStore = await cookies();

  // Limpiar cookie JWT del backend
  cookieStore.delete(AUTH_TOKEN_COOKIE_NAME);

  // Limpiar sesiones de NextAuth (Google OAuth y credentials)
  cookieStore.delete('next-auth.session-token');
  cookieStore.delete('__Secure-next-auth.session-token');
  cookieStore.delete('next-auth.csrf-token');
  cookieStore.delete('__Host-next-auth.csrf-token');
  cookieStore.delete('next-auth.callback-url');

  redirect('/');
}
