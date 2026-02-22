'use client';

import { useState, useEffect } from 'react';

interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

export default function OrdenesAdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      // TODO: Implementar llamada real a la API
      // const data = await getOrders();
      
      // Mock data por ahora
      setTimeout(() => {
        const mockOrders: Order[] = [
          {
            id: 1,
            orderNumber: 'ORD-2024-001',
            customerName: 'Juan Pérez',
            customerEmail: 'juan@example.com',
            total: 45000,
            status: 'PENDING',
            paymentStatus: 'PENDING',
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            orderNumber: 'ORD-2024-002',
            customerName: 'María González',
            customerEmail: 'maria@example.com',
            total: 78500,
            status: 'CONFIRMED',
            paymentStatus: 'PAID',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: 3,
            orderNumber: 'ORD-2024-003',
            customerName: 'Carlos Rojas',
            customerEmail: 'carlos@example.com',
            total: 32000,
            status: 'SHIPPED',
            paymentStatus: 'PAID',
            createdAt: new Date(Date.now() - 7200000).toISOString(),
          },
          {
            id: 4,
            orderNumber: 'ORD-2024-004',
            customerName: 'Ana Silva',
            customerEmail: 'ana@example.com',
            total: 156000,
            status: 'DELIVERED',
            paymentStatus: 'PAID',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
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

  const handleUpdateStatus = async (orderId: number, newStatus: string) => {
    try {
      // TODO: Implementar updateOrderStatus
      alert(`Actualizar orden ${orderId} a ${newStatus} - Por implementar`);
    } catch (error) {
      console.error('Error updating order:', error);
      alert('Error al actualizar la orden');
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

  const getPaymentBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pendiente', className: 'warning' },
      PAID: { label: 'Pagado', className: 'success' },
      FAILED: { label: 'Fallido', className: 'danger' },
      REFUNDED: { label: 'Reembolsado', className: 'info' },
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

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !filterStatus || order.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === 'PENDING').length,
    confirmed: orders.filter((o) => o.status === 'CONFIRMED').length,
    shipped: orders.filter((o) => o.status === 'SHIPPED').length,
  };

  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Gestión de Órdenes</h1>
        <div className="admin-header-actions">
          <button className="admin-btn admin-btn-secondary" onClick={fetchOrders}>
            🔄 Refrescar
          </button>
        </div>
      </div>

      {/* Stats Rápidas */}
      <div className="admin-stats-grid" style={{ marginBottom: '30px' }}>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Total Órdenes</div>
          <div className="admin-stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Pendientes</div>
          <div className="admin-stat-value">{stats.pending}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Confirmadas</div>
          <div className="admin-stat-value">{stats.confirmed}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Enviadas</div>
          <div className="admin-stat-value">{stats.shipped}</div>
        </div>
      </div>

      {/* Tabla de Órdenes */}
      <div className="admin-table-container">
        <div className="admin-table-header">
          <h2 className="admin-table-title">Órdenes ({filteredOrders.length})</h2>
          <div className="admin-table-search">
            <input
              type="text"
              placeholder="Buscar por número, cliente o email..."
              className="admin-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              className="admin-form-select"
              style={{ width: '180px' }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="CONFIRMED">Confirmada</option>
              <option value="SHIPPED">Enviada</option>
              <option value="DELIVERED">Entregada</option>
              <option value="CANCELLED">Cancelada</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="admin-loading">Cargando órdenes...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">📦</div>
            <div className="admin-empty-text">
              {searchTerm || filterStatus
                ? 'No se encontraron órdenes con los filtros aplicados'
                : 'No hay órdenes registradas'}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Número de Orden</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Pago</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.orderNumber}</strong>
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: 600 }}>{order.customerName}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {order.customerEmail}
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{formatCurrency(order.total)}</strong>
                    </td>
                    <td>{getStatusBadge(order.status)}</td>
                    <td>{getPaymentBadge(order.paymentStatus)}</td>
                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                      {formatDate(order.createdAt)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => alert(`Ver detalles de orden ${order.id} - Por implementar`)}
                        >
                          👁️ Ver
                        </button>
                        {order.status === 'PENDING' && (
                          <button
                            className="admin-btn admin-btn-success admin-btn-sm"
                            onClick={() => handleUpdateStatus(order.id, 'CONFIRMED')}
                          >
                            ✓ Confirmar
                          </button>
                        )}
                        {order.status === 'CONFIRMED' && (
                          <button
                            className="admin-btn admin-btn-primary admin-btn-sm"
                            onClick={() => handleUpdateStatus(order.id, 'SHIPPED')}
                          >
                            📦 Enviar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
