'use client';

import { useState, useEffect } from 'react';
import { createManualOrder, deleteOrder, getOrdersPaginated, updateOrder, updateOrderStatus, updatePaymentStatus } from '@/services/adminService';
import { Pagination } from '@/components/Pagination';
import { Order } from '@/services/orderService';
import { getProducts, Product } from '@/services/catalogService';
import { CHILE_REGIONS } from '@/constants/checkout';

export default function OrdenesAdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editAddress, setEditAddress] = useState('');
  const [editRegion, setEditRegion] = useState('Metropolitana');
  const [editStatus, setEditStatus] = useState<Order['status']>('PENDING');
  const [editPaymentStatus, setEditPaymentStatus] = useState<Order['payment_status']>('PENDING');
  const [manualUserId, setManualUserId] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualRegion, setManualRegion] = useState('Metropolitana');
  const [products, setProducts] = useState<Product[]>([]);
  const [manualItems, setManualItems] = useState<Array<{ sku: string; quantity: string; unit_price: string }>>([
    { sku: '', quantity: '1', unit_price: '' },
  ]);
  const limit = 20;

  useEffect(() => {
    fetchOrders();
  }, [currentPage, filterStatus]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const result = await getProducts({ limit: 1000, in_stock: true, sort: 'name_asc' });
      setProducts(result.products || []);
    } catch (error) {
      console.error('Error fetching products for manual order:', error);
    }
  };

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

  const handleDeleteOrder = async (order: Order) => {
    if (!confirm(`¿Borrar la orden ${order.order_number}? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      await deleteOrder(order.id);
      alert('Orden borrada exitosamente');
      fetchOrders();
    } catch (error: any) {
      console.error('Error deleting order:', error);
      alert(error.message || 'No se pudo borrar la orden');
    }
  };

  const handleEditOrder = (order: Order) => {
    setEditingOrder(order);
    setEditAddress(order.delivery_address || '');
    setEditRegion(order.region || 'Metropolitana');
    setEditStatus(order.status);
    setEditPaymentStatus(order.payment_status);
  };

  const handleSaveOrderEdit = async () => {
    if (!editingOrder) return;
    if (!editAddress.trim()) {
      alert('La dirección es obligatoria');
      return;
    }

    setSavingEdit(true);
    try {
      await updateOrder(editingOrder.id, {
        delivery_address: editAddress.trim(),
        region: editRegion.trim() || 'Metropolitana',
      });

      if (editStatus !== editingOrder.status) {
        await updateOrderStatus(editingOrder.id, editStatus);
      }

      if (editPaymentStatus !== editingOrder.payment_status) {
        await updatePaymentStatus(editingOrder.id, editPaymentStatus);
      }

      alert('Orden actualizada exitosamente');
      setEditingOrder(null);
      fetchOrders();
    } catch (error: any) {
      console.error('Error updating order:', error);
      alert(error.message || 'Error al editar la orden');
    } finally {
      setSavingEdit(false);
    }
  };

  const updateManualItem = (index: number, field: 'sku' | 'quantity' | 'unit_price', value: string) => {
    setManualItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;

        const next = { ...item, [field]: value };
        if (field === 'sku') {
          const selected = products.find((product) => product.sku === value);
          if (selected && !next.unit_price) {
            next.unit_price = String(Math.round(selected.base_price_clp));
          }
        }

        return next;
      })
    );
  };

  const addManualItem = () => {
    setManualItems((prev) => [...prev, { sku: '', quantity: '1', unit_price: '' }]);
  };

  const removeManualItem = (index: number) => {
    setManualItems((prev) => prev.filter((_, i) => i !== index));
  };

  const resetManualForm = () => {
    setManualUserId('');
    setManualAddress('');
    setManualRegion('Metropolitana');
    setManualItems([{ sku: '', quantity: '1', unit_price: '' }]);
  };

  const handleCreateManualOrder = async () => {
    const userId = Number(manualUserId);
    if (!Number.isInteger(userId) || userId <= 0) {
      alert('Ingresa un user_id válido');
      return;
    }
    if (!manualAddress.trim()) {
      alert('La dirección es obligatoria');
      return;
    }

    const parsedItems = manualItems
      .map((item) => ({
        sku: item.sku.trim(),
        quantity: Number(item.quantity),
        unit_price: item.unit_price.trim() ? Number(item.unit_price) : undefined,
      }))
      .filter((item) => item.sku && item.quantity > 0 && (!item.unit_price || item.unit_price > 0));

    if (parsedItems.length === 0) {
      alert('Debes agregar al menos un item válido (SKU y cantidad)');
      return;
    }

    setCreatingOrder(true);
    try {
      const order = await createManualOrder({
        user_id: userId,
        delivery_address: manualAddress.trim(),
        region: manualRegion.trim() || 'Metropolitana',
        items: parsedItems,
      });
      alert(`Orden manual creada: ${order.order_number}`);
      setShowCreateForm(false);
      resetManualForm();
      fetchOrders();
    } catch (error: any) {
      console.error('Error creating manual order:', error);
      alert(error.message || 'Error al crear orden manual');
    } finally {
      setCreatingOrder(false);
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
          <button
            className="admin-btn admin-btn-primary"
            onClick={() => setShowCreateForm((prev) => !prev)}
          >
            ➕ Crear Orden Manual
          </button>
          <button className="admin-btn admin-btn-secondary" onClick={fetchOrders}>
            🔄 Refrescar
          </button>
        </div>
      </div>

      {showCreateForm && (
        <div
          className="admin-modal-overlay"
          onClick={() => {
            setShowCreateForm(false);
            resetManualForm();
          }}
        >
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '920px' }}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Crear orden manual (respaldo)</h3>
              <button
                className="admin-modal-close"
                onClick={() => {
                  setShowCreateForm(false);
                  resetManualForm();
                }}
              >
                ×
              </button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-form-grid" style={{ marginBottom: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">User ID</label>
                  <input className="admin-form-input" value={manualUserId} onChange={(e) => setManualUserId(e.target.value)} placeholder="Ej: 1" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Región</label>
                  <select className="admin-form-select" value={manualRegion} onChange={(e) => setManualRegion(e.target.value)}>
                    {CHILE_REGIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="admin-form-group" style={{ marginBottom: '16px' }}>
                <label className="admin-form-label">Dirección de entrega</label>
                <input className="admin-form-input" value={manualAddress} onChange={(e) => setManualAddress(e.target.value)} placeholder="Av. Siempre Viva 123" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <label className="admin-form-label" style={{ marginBottom: 0 }}>Items de la orden</label>
                <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={addManualItem}>+ Agregar item</button>
              </div>

              {manualItems.map((item, index) => (
                <div key={index} className="admin-form-grid" style={{ marginBottom: '10px', alignItems: 'end' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Producto (SKU)</label>
                    <select
                      className="admin-form-select"
                      value={item.sku}
                      onChange={(e) => updateManualItem(index, 'sku', e.target.value)}
                    >
                      <option value="">Selecciona un SKU</option>
                      {products.map((product) => (
                        <option key={`${product.id}-${product.sku}`} value={product.sku}>
                          {product.sku} - {product.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Cantidad</label>
                    <input className="admin-form-input" value={item.quantity} onChange={(e) => updateManualItem(index, 'quantity', e.target.value)} placeholder="1" />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Precio Unitario (opcional)</label>
                    <input className="admin-form-input" value={item.unit_price} onChange={(e) => updateManualItem(index, 'unit_price', e.target.value)} placeholder="Se completa desde SKU" />
                  </div>
                  <div>
                    <button
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      onClick={() => removeManualItem(index)}
                      disabled={manualItems.length === 1}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn-secondary" onClick={() => { setShowCreateForm(false); resetManualForm(); }}>
                Cancelar
              </button>
              <button className="admin-btn admin-btn-primary" onClick={handleCreateManualOrder} disabled={creatingOrder}>
                {creatingOrder ? 'Creando...' : 'Crear Orden'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingOrder && (
        <div className="admin-modal-overlay" onClick={() => setEditingOrder(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '760px' }}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Editar orden {editingOrder.order_number}</h3>
              <button className="admin-modal-close" onClick={() => setEditingOrder(null)}>×</button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-form-grid" style={{ marginBottom: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">User ID</label>
                  <input className="admin-form-input" value={String(editingOrder.user_id)} disabled />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Total</label>
                  <input className="admin-form-input" value={formatCurrency(editingOrder.total_clp)} disabled />
                </div>
              </div>

              <div className="admin-form-group" style={{ marginBottom: '16px' }}>
                <label className="admin-form-label">Dirección de entrega</label>
                <input
                  className="admin-form-input"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Dirección"
                />
              </div>

              <div className="admin-form-grid" style={{ marginBottom: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Región</label>
                  <select className="admin-form-select" value={editRegion} onChange={(e) => setEditRegion(e.target.value)}>
                    {CHILE_REGIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Estado orden</label>
                  <select
                    className="admin-form-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Order['status'])}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="DISPATCHED">DISPATCHED</option>
                    <option value="IN_TRANSIT">IN_TRANSIT</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Estado pago</label>
                  <select
                    className="admin-form-select"
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as Order['payment_status'])}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="REFUNDED">REFUNDED</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn-secondary" onClick={() => setEditingOrder(null)}>
                Cancelar
              </button>
              <button className="admin-btn admin-btn-primary" onClick={handleSaveOrderEdit} disabled={savingEdit}>
                {savingEdit ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                        <button
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => handleEditOrder(order)}
                        >
                          ✏️ Editar
                        </button>
                        <button
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDeleteOrder(order)}
                        >
                          🗑️ Borrar
                        </button>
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
