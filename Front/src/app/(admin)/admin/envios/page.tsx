'use client';

import { useState, useEffect } from 'react';
import { 
  getAllShipments, 
  Shipment, 
  assignDriver, 
  updateShipmentStatus,
  getAllUsers 
} from '@/services/adminService';

export default function EnviosAdminPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedShipment, setSelectedShipment] = useState<number | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [shipmentsData, usersData] = await Promise.all([
        getAllShipments(),
        getAllUsers({ role: 'driver' })
      ]);
      setShipments(Array.isArray(shipmentsData) ? shipmentsData : []);
      setDrivers(Array.isArray(usersData) ? usersData : []);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('No se pudieron cargar los envios');
      setShipments([]);
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignDriver = async (shipmentId: number, driverId: number) => {
    if (!driverId) {
      alert('Por favor seleccione un conductor');
      return;
    }

    try {
      await assignDriver(shipmentId, driverId);
      alert('Conductor asignado exitosamente');
      setSelectedShipment(null);
      setSelectedDriver(null);
      fetchData();
    } catch (error: any) {
      console.error('Error assigning driver:', error);
      alert(error.message || 'Error al asignar conductor');
    }
  };

  const handleUpdateStatus = async (shipmentId: number, newStatus: Shipment['status']) => {
    if (!confirm(`¿Actualizar envío a estado: ${newStatus}?`)) {
      return;
    }

    try {
      await updateShipmentStatus(shipmentId, newStatus);
      alert('Estado actualizado exitosamente');
      fetchData();
    } catch (error: any) {
      console.error('Error updating shipment:', error);
      alert(error.message || 'Error al actualizar el envío');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pendiente', className: 'warning' },
      DISPATCHED: { label: 'Despachado', className: 'info' },
      IN_TRANSIT: { label: 'En Tránsito', className: 'primary' },
      DELIVERED: { label: 'Entregado', className: 'success' },
      FAILED: { label: 'Fallido', className: 'danger' },
    };

    const statusInfo = statusMap[status] || { label: status, className: 'info' };
    return <span className={`admin-badge ${statusInfo.className}`}>{statusInfo.label}</span>;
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

  const filteredShipments = shipments.filter((shipment) => {
    return !filterStatus || shipment.status === filterStatus;
  });

  const stats = {
    total: shipments.length,
    pending: shipments.filter((s) => s.status === 'PENDING').length,
    inTransit: shipments.filter((s) => s.status === 'IN_TRANSIT').length,
    delivered: shipments.filter((s) => s.status === 'DELIVERED').length,
  };

  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Gestión de Envíos</h1>
        <div className="admin-header-actions">
          <button className="admin-btn admin-btn-secondary" onClick={fetchData}>
            🔄 Refrescar
          </button>
        </div>
      </div>

      {/* Stats Rápidas */}
      <div className="admin-stats-grid" style={{ marginBottom: '30px' }}>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Total Envíos</div>
          <div className="admin-stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Pendientes</div>
          <div className="admin-stat-value">{stats.pending}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">En Tránsito</div>
          <div className="admin-stat-value">{stats.inTransit}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Entregados</div>
          <div className="admin-stat-value">{stats.delivered}</div>
        </div>
      </div>

      {/* Tabla de Envíos */}
      <div className="admin-table-container">
        <div className="admin-table-header">
          <h2 className="admin-table-title">Envíos ({filteredShipments.length})</h2>
          <div className="admin-table-search">
            <select
              className="admin-form-select"
              style={{ width: '180px' }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="DISPATCHED">Despachado</option>
              <option value="IN_TRANSIT">En Tránsito</option>
              <option value="DELIVERED">Entregado</option>
              <option value="FAILED">Fallido</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="admin-loading">Cargando envíos...</div>
        ) : error ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">⚠️</div>
            <div className="admin-empty-text">{error}</div>
          </div>
        ) : filteredShipments.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">🚚</div>
            <div className="admin-empty-text">
              {filterStatus
                ? 'No se encontraron envíos con el filtro aplicado'
                : 'No hay envíos registrados'}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Orden</th>
                  <th>Conductor</th>
                  <th>Estado</th>
                  <th>Ubicación</th>
                  <th>ETA</th>
                  <th>Creado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredShipments.map((shipment) => (
                  <tr key={shipment.id}>
                    <td>
                      <strong>#{shipment.id}</strong>
                    </td>
                    <td>
                      <strong>Orden #{shipment.order_id}</strong>
                    </td>
                    <td>
                      {shipment.driver_id ? (
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {shipment.driver_name || `Driver #${shipment.driver_id}`}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>
                            ID: {shipment.driver_id}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: '#f97316' }}>Sin asignar</span>
                      )}
                    </td>
                    <td>{getStatusBadge(shipment.status)}</td>
                    <td>
                      {typeof shipment.current_latitude === 'number' && typeof shipment.current_longitude === 'number' ? (
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {shipment.current_latitude.toFixed(4)}, {shipment.current_longitude.toFixed(4)}
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Sin datos</span>
                      )}
                    </td>
                    <td>
                      {shipment.estimated_arrival ? (
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {formatDate(shipment.estimated_arrival)}
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>-</span>
                      )}
                    </td>
                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                      {formatDate(shipment.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {!shipment.driver_id && shipment.status === 'PENDING' && (
                          <>
                            {selectedShipment === shipment.id ? (
                              <>
                                <select
                                  className="admin-form-select admin-btn-sm"
                                  value={selectedDriver || ''}
                                  onChange={(e) => setSelectedDriver(Number(e.target.value))}
                                  style={{ padding: '4px 8px', fontSize: '13px' }}
                                >
                                  <option value="">Seleccionar...</option>
                                  {drivers.map((driver) => (
                                    <option key={driver.id} value={driver.id}>
                                      {driver.name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  className="admin-btn admin-btn-success admin-btn-sm"
                                  onClick={() => handleAssignDriver(shipment.id, selectedDriver!)}
                                >
                                  ✓
                                </button>
                                <button
                                  className="admin-btn admin-btn-secondary admin-btn-sm"
                                  onClick={() => {
                                    setSelectedShipment(null);
                                    setSelectedDriver(null);
                                  }}
                                >
                                  ✕
                                </button>
                              </>
                            ) : (
                              <button
                                className="admin-btn admin-btn-primary admin-btn-sm"
                                onClick={() => setSelectedShipment(shipment.id)}
                              >
                                👤 Asignar
                              </button>
                            )}
                          </>
                        )}
                        {shipment.status === 'PENDING' && shipment.driver_id && (
                          <button
                            className="admin-btn admin-btn-info admin-btn-sm"
                            onClick={() => handleUpdateStatus(shipment.id, 'DISPATCHED')}
                          >
                            🚀 Despachar
                          </button>
                        )}
                        {shipment.status === 'DISPATCHED' && (
                          <button
                            className="admin-btn admin-btn-primary admin-btn-sm"
                            onClick={() => handleUpdateStatus(shipment.id, 'IN_TRANSIT')}
                          >
                            🚚 En Tránsito
                          </button>
                        )}
                        {shipment.status === 'IN_TRANSIT' && (
                          <button
                            className="admin-btn admin-btn-success admin-btn-sm"
                            onClick={() => handleUpdateStatus(shipment.id, 'DELIVERED')}
                          >
                            ✓ Entregar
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

