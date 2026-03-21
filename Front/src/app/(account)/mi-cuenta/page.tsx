import { obtenerUsuarioActual } from '@/lib/auth-utils';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';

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

function getStatusBadge(status: string): { color: string; text: string } {
  const statusMap: Record<string, { color: string; text: string }> = {
    'PENDING': { color: 'bg-yellow-100 text-yellow-800', text: 'Pendiente' },
    'CONFIRMED': { color: 'bg-blue-100 text-blue-800', text: 'Confirmado' },
    'DISPATCHED': { color: 'bg-purple-100 text-purple-800', text: 'Despachado' },
    'IN_TRANSIT': { color: 'bg-indigo-100 text-indigo-800', text: 'En Tránsito' },
    'DELIVERED': { color: 'bg-green-100 text-green-800', text: 'Entregado' },
    'CANCELLED': { color: 'bg-red-100 text-red-800', text: 'Cancelado' },
  };
  return statusMap[status] || { color: 'bg-gray-100 text-gray-800', text: status };
}

function getPaymentBadge(status: string): { color: string; text: string } {
  const statusMap: Record<string, { color: string; text: string }> = {
    'PENDING': { color: 'bg-yellow-100 text-yellow-800', text: 'Pendiente' },
    'APPROVED': { color: 'bg-green-100 text-green-800', text: 'Aprobado' },
    'REJECTED': { color: 'bg-red-100 text-red-800', text: 'Rechazado' },
    'REFUNDED': { color: 'bg-gray-100 text-gray-800', text: 'Reembolsado' },
  };
  return statusMap[status] || { color: 'bg-gray-100 text-gray-800', text: status };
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
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-2 font-semibold text-gray-700">Orden</th>
                  <th className="text-left py-3 px-2 font-semibold text-gray-700">Fecha</th>
                  <th className="text-left py-3 px-2 font-semibold text-gray-700">Total</th>
                  <th className="text-left py-3 px-2 font-semibold text-gray-700">Estado</th>
                  <th className="text-left py-3 px-2 font-semibold text-gray-700">Pago</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const statusBadge = getStatusBadge(order.status);
                  const paymentBadge = getPaymentBadge(order.payment_status);
                  return (
                    <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-2 font-medium text-blue-600">
                        #{order.order_number}
                      </td>
                      <td className="py-3 px-2 text-gray-600">
                        {new Date(order.created_at).toLocaleDateString('es-CL')}
                      </td>
                      <td className="py-3 px-2 font-medium">
                        ${order.total_amount?.toLocaleString('es-CL') || 0}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge.color}`}>
                          {statusBadge.text}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${paymentBadge.color}`}>
                          {paymentBadge.text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
