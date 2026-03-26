import { logout } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  // Verificar si hay sesión de NextAuth (Google)
  const session = await getServerSession(authOptions);
  
  if (session) {
    // Si hay sesión de NextAuth, redirigir a NextAuth signout
    redirect('/api/auth/signout');
  }
  
  // Si no, usar logout tradicional (cookie)
  await logout();
  redirect('/');
}
