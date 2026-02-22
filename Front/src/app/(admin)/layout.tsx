import { redirect } from 'next/navigation';
import { obtenerUsuarioActual } from '@/lib/auth-utils';
import AdminSidebar from './components/AdminSidebar';
import '@/Diseño/admin.css';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Verificar autenticación y rol de admin
  const usuario = await obtenerUsuarioActual();

  if (!usuario) {
    redirect('/login?redirect=/admin');
  }

  if (!usuario.esAdmin) {
    redirect('/?error=unauthorized');
  }

  return (
    <div className="admin-container">
      <AdminSidebar usuario={usuario} />
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
