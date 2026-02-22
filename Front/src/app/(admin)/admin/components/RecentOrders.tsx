'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
}

export default function RecentOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecentOrders();
  }, []);

  const fetchRecentOrders = async () => {
    try {
      // TODO: Implementar llamada real a la API
      setTimeout(() => {
        const mockOrders: Order[] = [
          {
            id: 1,
            orderNumber: 'ORD-2024-001',
            customerName: 'Juan Pérez',
            total: 45000,
            status: 'PENDING',
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            orderNumber: 'ORD-2024-002',
            customerName: 'María González',
            total: 78500,
            status: 'CONFIRMED',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: 3,
            orderNumber: 'ORD-2024-003',
            customerName: 'Carlos Rojas',
            total: 32000,
            status: 'SHIPPED',
            createdAt: new Date(Date.now() - 7200000).toISOString(),
          },
        ];
        setOrders(mockOrders);
        setLoading(false);
      }, 500);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pendiente', className: 'warning' },
      CONFIRMED: { label: 'Confirmada', className: 'info' },
      SHIPPED: { label: 'Enviada', className: 'success' },
      DELIVERED: { label: 'Entregada', className: 'success' },
      CANCELLED: { label: 'Cancelada', className: 'danger' },
    };

    const statusInfo = statusMap[status] || { label: status, className: 'info' };
    return <span className={`admin-badge ${statusInfo.className}`}>{statusInfo.label}</span>;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-CL', {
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
                  <strong>{order.orderNumber}</strong>
                </td>
                <td>{order.customerName}</td>
                <td>
                  <strong>{formatCurrency(order.total)}</strong>
                </td>
                <td>{getStatusBadge(order.status)}</td>
                <td style={{ fontSize: '13px', color: '#64748b' }}>
                  {formatDate(order.createdAt)}
                </td>
                <td>
                  <Link
                    href={`/admin/ordenes/${order.id}`}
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
