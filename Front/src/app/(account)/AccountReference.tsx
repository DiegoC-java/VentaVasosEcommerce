import { obtenerUsuarioActual } from '@/lib/auth-utils';
import { redirect } from 'next/navigation';

/**
 * AccountReference - Enrutador de Cuenta
 * Muestra la información del usuario autenticado
 */
export async function AccountReference() {
  const usuario = await obtenerUsuarioActual();

  if (!usuario) {
    redirect('/login');
  }

  return (
    <div className="mi-cuenta-container">
      <h1 className="title">Mi Cuenta</h1>
      <div className="card">
        <p><strong>Email:</strong> {usuario.email}</p>
        <p><strong>ID:</strong> {usuario.usuarioId}</p>
        <p><strong>Admin:</strong> {usuario.esAdmin ? 'Sí' : 'No'}</p>
      </div>
    </div>
  );
}
