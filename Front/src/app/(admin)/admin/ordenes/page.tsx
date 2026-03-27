'use client';

import { useState, useEffect } from 'react';
import { getOrdersPaginated, updateOrderStatus, updatePaymentStatus } from '@/services/adminService';
import { Pagination } from '@/components/Pagination';
import { Order } from '@/services/orderService';

export default function OrdenesAdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    fetchOrders();
  }, [currentPage, filterStatus]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await getOrdersPaginated(currentPage, limit, filterStatus || undefined);
      setOrders(Array.isArray(result.orders) ? result.orders : []);
      setTotal(result.total);
      setTotalPages(result.total_pages);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setError('No se pudieron cargar las ordenes');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId: number, newStatus: Order['status']) => {
    if (!confirm(`¿Actualizar orden a estado: ${newStatus}?`)) {
      return;
    }

    try {
      await updateOrderStatus(orderId, newStatus);
      alert('Estado actualizado exitosamente');
      fetchOrders();
    } catch (error: any) {
      console.error('Error updating order:', error);
      alert(error.message || 'Error al actualizar la orden');
    }
  };

  const handleUpdatePaymentStatus = async (orderId: number, newStatus: Order['payment_status']) => {
    if (!confirm(`¿Actualizar estado de pago a: ${newStatus}?`)) {
      return;
    }

    try {
      await updatePaymentStatus(orderId, newStatus);
      alert('Estado de pago actualizado exitosamente');
      fetchOrders();
    } catch (error: any) {
      console.error('Error updating payment status:', error);
      alert(error.message || 'Error al actualizar el estado de pago');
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

  const getPaymentBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pendiente', className: 'warning' },
      APPROVED: { label: 'Aprobado', className: 'success' },
      REJECTED: { label: 'Rechazado', className: 'danger' },
      REFUNDED: { label: 'Reembolsado', className: 'info' },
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

  const normalizedSearchTerm = searchTerm.toLowerCase();
  const filteredOrders = orders.filter((order) => {
    const orderNumber = (order?.order_number || '').toLowerCase();
    const userId = order?.user_id != null ? String(order.user_id) : '';
    const matchesSearch =
      orderNumber.includes(normalizedSearchTerm) ||
      userId.includes(searchTerm);
    return matchesSearch;
  });

  const stats = {
    total: total,
    pending: orders.filter((o) => o.status === 'PENDING').length,
    confirmed: orders.filter((o) => o.status === 'CONFIRMED').length,
    dispatched: orders.filter((o) => o.status === 'DISPATCHED').length,
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
          <div className="admin-stat-title">Despachadas</div>
          <div className="admin-stat-value">{stats.dispatched}</div>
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
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="CONFIRMED">Confirmada</option>
              <option value="DISPATCHED">Despachada</option>
              <option value="IN_TRANSIT">En Tránsito</option>
              <option value="DELIVERED">Entregada</option>
              <option value="CANCELLED">Cancelada</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="admin-loading">Cargando órdenes...</div>
        ) : error ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">⚠️</div>
            <div className="admin-empty-text">{error}</div>
          </div>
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
                      <strong>{order.order_number}</strong>
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: 600 }}>User ID: {order.user_id}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {order.delivery_address || 'Sin dirección'}
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{formatCurrency(order.total_clp)}</strong>
                    </td>
                    <td>{getStatusBadge(order.status)}</td>
                    <td>{getPaymentBadge(order.payment_status)}</td>
                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                      {formatDate(order.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
                            onClick={() => handleUpdateStatus(order.id, 'DISPATCHED')}
                          >
                            📦 Despachar
                          </button>
                        )}
                        {order.status === 'DISPATCHED' && (
                          <button
                            className="admin-btn admin-btn-info admin-btn-sm"
                            onClick={() => handleUpdateStatus(order.id, 'IN_TRANSIT')}
                          >
                            🚚 En Tránsito
                          </button>
                        )}
                        {order.status === 'IN_TRANSIT' && (
                          <button
                            className="admin-btn admin-btn-success admin-btn-sm"
                            onClick={() => handleUpdateStatus(order.id, 'DELIVERED')}
                          >
                            ✓ Entregada
                          </button>
                        )}
                        {order.payment_status === 'PENDING' && (
                          <button
                            className="admin-btn admin-btn-warning admin-btn-sm"
                            onClick={() => handleUpdatePaymentStatus(order.id, 'APPROVED')}
                          >
                            💰 Aprobar Pago
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Paginación */}
            <div className="mt-6">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
