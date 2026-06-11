export const dynamic = 'force-dynamic';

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
    return data.success ? (data.data || []) : [];
  } catch {
    return [];
  }
}

export default async function MiCuentaPage() {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect('/login');

  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value || '';
  const orders = await getUserOrders(usuario?.id || 0, token);

  const completedOrders = orders.filter(o => o.status === 'DELIVERED').length;
  const pendingOrders = orders.filter(o => ['PENDING', 'CONFIRMED', 'DISPATCHED', 'IN_TRANSIT'].includes(o.status)).length;
  const totalSpent = orders
    .filter(o => o.payment_status === 'APPROVED')
    .reduce((sum, o) => sum + (o.total_amount || 0), 0);

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">

        {/* Profile Header */}
        <div className="bg-white rounded border border-[#E5E7EB] p-6 sm:p-8 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#111827] mb-1">{usuario.nombre}</h1>
            <div className="flex gap-2 mt-2">
              {usuario.esAdmin ? (
                <span className="px-3 py-1 bg-[#111827] text-white text-xs font-bold uppercase rounded">Admin</span>
              ) : (
                <span className="px-3 py-1 bg-[#F3F4F6] text-[#374151] text-xs font-medium rounded">Cliente</span>
              )}
              <span className="px-3 py-1 bg-[#F3F4F6] text-[#6B7280] text-xs font-medium rounded">ID #{usuario.id}</span>
            </div>
          </div>
          <Link
            href="/mi-cuenta/editar"
            className="inline-block px-5 py-2.5 bg-[#FACC15] text-[#000000] font-semibold rounded hover:bg-[#EAB308] transition text-sm text-center no-underline"
          >
            Editar Perfil
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded border border-[#E5E7EB] p-6">
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Total Pedidos</p>
            <p className="text-3xl font-bold text-[#111827]">{orders.length}</p>
            <p className="text-xs text-[#9CA3AF] mt-1">{completedOrders} completados</p>
          </div>
          <div className="bg-white rounded border border-[#E5E7EB] p-6">
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">En Proceso</p>
            <p className="text-3xl font-bold text-[#111827]">{pendingOrders}</p>
            <p className="text-xs text-[#9CA3AF] mt-1">Pedidos activos</p>
          </div>
          <div className="bg-white rounded border border-[#E5E7EB] p-6">
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Total Gastado</p>
            <p className="text-3xl font-bold text-[#111827]">${totalSpent.toLocaleString('es-CL')}</p>
            <p className="text-xs text-[#9CA3AF] mt-1">En compras aprobadas</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          {[
            { href: '/favoritos', label: 'Mis Favoritos', desc: 'Ver productos guardados' },
            { href: '/productos', label: 'Tienda', desc: 'Explorar productos' },
            { href: '/carrito', label: 'Carrito', desc: 'Ver mi carrito' },
            { href: '/cupones', label: 'Cupones', desc: 'Ver descuentos' },
            { href: '/tracking', label: 'Rastrear Pedido', desc: 'Ver ubicación' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="bg-white rounded border border-[#E5E7EB] p-4 hover:border-[#FACC15] hover:shadow-sm transition-all no-underline"
            >
              <h3 className="font-semibold text-[#111827] text-sm mb-0.5">{item.label}</h3>
              <p className="text-xs text-[#6B7280]">{item.desc}</p>
            </Link>
          ))}
          {usuario?.esAdmin && (
            <Link
              href="/admin"
              className="bg-[#111827] rounded border border-[#111827] p-4 hover:bg-[#1F2937] transition-all no-underline"
            >
              <h3 className="font-semibold text-white text-sm mb-0.5">Panel Admin</h3>
              <p className="text-xs text-[#9CA3AF]">Gestionar sistema</p>
            </Link>
          )}
        </div>

        {/* Orders */}
        <div className="bg-white rounded border border-[#E5E7EB] p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#111827]">Historial de Pedidos</h2>
            {orders.length > 0 && (
              <Link href="/productos" className="text-sm font-medium text-[#374151] hover:text-[#111827] no-underline">
                Hacer otro pedido
              </Link>
            )}
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-[#6B7280] mb-4">Aún no tienes pedidos</p>
              <p className="text-sm text-[#9CA3AF] mb-6">Explora nuestro catálogo y haz tu primera compra</p>
              <Link
                href="/productos"
                className="inline-block px-6 py-3 bg-[#FACC15] text-[#000000] rounded font-semibold hover:bg-[#EAB308] transition no-underline"
              >
                Explorar Productos
              </Link>
            </div>
          ) : (
            <OrdersTableClient orders={orders} />
          )}
        </div>

        {/* Logout */}
        <div className="mt-6 text-center">
          <a
            href="/api/logout"
            className="inline-block px-6 py-3 bg-white text-[#374151] border border-[#D1D5DB] rounded font-medium hover:bg-[#F9FAFB] transition no-underline"
          >
            Cerrar Sesión
          </a>
        </div>

      </div>
    </div>
  );
}
