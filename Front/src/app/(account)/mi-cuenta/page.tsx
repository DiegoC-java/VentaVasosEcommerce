import { obtenerUsuarioActual } from '@/lib/auth-utils';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';

import { OrdersTableClient } from './OrdersTableClient.tsx';

const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

interface Order {
  id: number;
  order_number: string;
  total_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
}

async function getUserOrders(userId: number, token: string): Promise<Order[]> {
  try {
    const response = await fetch(`${API_URL}/orders/user/${userId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
      cache: 'no-store',
    });
    
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.success ? data.data : [];
  } catch {
    return [];
  }
}

export default async function MiCuentaPage() {
  const usuario = await obtenerUsuarioActual();

  if (!usuario) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value || '';
  const orders = await getUserOrders(usuario.id, token);

  return (
    <div className="mi-cuenta-container">
      <h1 className="title">👤 Mi Cuenta</h1>

      {/* Información del Usuario */}
      <div className="card">
        <h2>Información Personal</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Nombre</p>
            <p className="font-medium">{usuario.nombre}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Email</p>
            <p className="font-medium">{usuario.email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">ID de Cliente</p>
            <p className="font-medium">#{usuario.id}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Tipo de Cuenta</p>
            <p className="font-medium">
              {usuario.esAdmin ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                  Administrador
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  Cliente
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Acciones Rápidas */}
      <div className="card">
        <h2>Acciones Rápidas</h2>
        <div className="flex flex-wrap gap-3">
          <Link 
            href="/mi-cuenta/editar" 
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
          >
            ✏️ Editar Perfil
          </Link>
          <Link 
            href="/favoritos" 
            className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            ❤️ Mis Favoritos
          </Link>
          <Link 
            href="/productos" 
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            🛍️ Ir a la Tienda
          </Link>
          <Link 
            href="/carrito" 
            className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            🛒 Ver Carrito
          </Link>
          {usuario.esAdmin && (
            <Link 
              href="/admin" 
              className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
            >
              ⚙️ Panel Admin
            </Link>
          )}
          <a 
            href="/api/logout" 
            className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            🚪 Cerrar Sesión
          </a>
        </div>
      </div>

      {/* Historial de Pedidos */}
      <div className="card">
        <h2>📦 Mis Pedidos</h2>
        {orders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">Aún no tienes pedidos</p>
            <Link 
              href="/productos" 
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Hacer mi primer pedido
            </Link>
          </div>
        ) : (
          <OrdersTableClient orders={orders} />
        )}
      </div>
    </div>
  );
}
