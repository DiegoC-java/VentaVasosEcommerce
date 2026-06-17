import { obtenerUsuarioActual } from '@/lib/auth-utils';
import { redirect } from 'next/navigation';
import AdminSidebar from './components/AdminSidebar';
import '@/Diseño/admin.css';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const usuario = await obtenerUsuarioActual();

  if (!usuario || !usuario.esAdmin) {
    redirect('/login?redirect=/admin');
  }

  return (
    <div className="admin-container">
      <AdminSidebar usuario={{
        nombre: usuario.nombre,
        email: usuario.email,
      }} />
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
