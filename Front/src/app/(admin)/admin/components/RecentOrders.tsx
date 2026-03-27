'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAllOrders } from '@/services/adminService';
import { Order } from '@/services/orderService';

export default function RecentOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecentOrders();
  }, []);

  const fetchRecentOrders = async () => {
    try {
      setLoading(true);
      const allOrders = await getAllOrders();
      // Tomar solo las últimas 5 órdenes
      const recentOrders = (Array.isArray(allOrders) ? allOrders : []).slice(0, 5);
      setOrders(recentOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pendiente', className: 'warning' },
      CONFIRMED: { label: 'Confirmada', className: 'info' },
      DISPATCHED: { label: 'Despachada', className: 'primary' },
      IN_TRANSIT: { label: 'En Tránsito', className: 'info' },
      DELIVERED: { label: 'Entregada', className: 'success' },
      CANCELLED: { label: 'Cancelada', className: 'danger' },
    };

    const statusInfo = statusMap[status] || { label: status, className: 'info' };
    return <span className={`admin-badge ${statusInfo.className}`}>{statusInfo.label}</span>;
  };

  const formatCurrency = (amount: number | null | undefined) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'Fecha no disponible';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'Fecha invalida';

    return date.toLocaleString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="admin-table-container">
      <div className="admin-table-header">
        <h2 className="admin-table-title">Órdenes Recientes</h2>
        <Link href="/admin/ordenes" className="admin-btn admin-btn-secondary admin-btn-sm">
          Ver Todas
        </Link>
      </div>

      {loading ? (
        <div className="admin-loading">Cargando órdenes...</div>
      ) : orders.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">📦</div>
          <div className="admin-empty-text">No hay órdenes recientes</div>
        </div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Número de Orden</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{order.order_number || 'Sin numero'}</strong>
                </td>
                <td>User #{order.user_id}</td>
                <td>
                  <strong>{formatCurrency(order.total_clp)}</strong>
                </td>
                <td>{getStatusBadge(order.status)}</td>
                <td style={{ fontSize: '13px', color: '#64748b' }}>
                  {formatDate(order.created_at)}
                </td>
                <td>
                  <Link
                    href={`/admin/ordenes`}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    Ver Detalles
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
