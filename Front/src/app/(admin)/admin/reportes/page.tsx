'use client';

import { useState, useEffect } from 'react';
import { 
  getSalesReport, 
  getInventoryReport, 
  exportOrdersCSV,
  exportOrdersPDF,
  SalesReport 
} from '@/services/adminService';

export default function ReportesAdminPage() {
  const [salesReport, setSalesReport] = useState<SalesReport | null>(null);
  const [inventoryReport, setInventoryReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchReports();
  }, [period]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sales, inventory] = await Promise.all([
        getSalesReport({ period, start_date: startDate, end_date: endDate }),
        getInventoryReport()
      ]);
      setSalesReport(sales);
      setInventoryReport(inventory);
    } catch (error) {
      console.error('Error fetching reports:', error);
      setError('No se pudieron cargar los reportes');
      setSalesReport(null);
      setInventoryReport(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const blob = await exportOrdersCSV({ start_date: startDate, end_date: endDate });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ordenes_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      alert('CSV exportado exitosamente');
    } catch (error: any) {
      console.error('Error exporting CSV:', error);
      alert(error.message || 'Error al exportar CSV');
    }
  };

  const handleExportPDF = async () => {
    try {
      const blob = await exportOrdersPDF({ start_date: startDate, end_date: endDate });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ordenes_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      alert('PDF exportado exitosamente');
    } catch (error: any) {
      console.error('Error exporting PDF:', error);
      alert(error.message || 'Error al exportar PDF');
    }
  };

  const formatCurrency = (amount: number | null | undefined) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);
  };

  if (loading) {
    return (
      <div className="admin-loading" style={{ minHeight: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Cargando reportes...
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-empty" style={{ minHeight: '300px' }}>
        <div className="admin-empty-icon">⚠️</div>
        <div className="admin-empty-text">{error}</div>
      </div>
    );
  }

  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Reportes y Analytics</h1>
        <div className="admin-header-actions">
          <button className="admin-btn admin-btn-secondary" onClick={fetchReports}>
            🔄 Refrescar
          </button>
          <button className="admin-btn admin-btn-success" onClick={handleExportCSV}>
            📥 Exportar CSV
          </button>
          <button className="admin-btn admin-btn-danger" onClick={handleExportPDF}>
            📄 Exportar PDF
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="admin-table-container" style={{ marginBottom: '30px' }}>
        <div className="admin-table-header">
          <h2 className="admin-table-title">Filtros de Reporte</h2>
        </div>
        <div style={{ padding: '20px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'end' }}>
          <div className="admin-form-group">
            <label className="admin-form-label">Período</label>
            <select
              className="admin-form-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
            >
              <option value="daily">Diario</option>
              <option value="weekly">Semanal</option>
              <option value="monthly">Mensual</option>
              <option value="yearly">Anual</option>
            </select>
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Fecha Inicio</label>
            <input
              type="date"
              className="admin-form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Fecha Fin</label>
            <input
              type="date"
              className="admin-form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <button className="admin-btn admin-btn-primary" onClick={fetchReports}>
            🔍 Aplicar Filtros
          </button>
        </div>
      </div>

      {/* Stats de Ventas */}
      {salesReport && (
        <div className="admin-stats-grid" style={{ marginBottom: '30px' }}>
          <div className="admin-stat-card">
            <div className="admin-stat-header">
              <div>
                <div className="admin-stat-title">Total Órdenes</div>
                <div className="admin-stat-value">{salesReport.total_orders}</div>
              </div>
              <div className="admin-stat-icon blue">📦</div>
            </div>
            <div className="admin-stat-change">Período: {salesReport.period}</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-header">
              <div>
                <div className="admin-stat-title">Ingresos Totales</div>
                <div className="admin-stat-value" style={{ fontSize: '24px' }}>
                  {formatCurrency(salesReport.total_revenue)}
                </div>
              </div>
              <div className="admin-stat-icon green">💰</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-header">
              <div>
                <div className="admin-stat-title">Valor Promedio</div>
                <div className="admin-stat-value" style={{ fontSize: '24px' }}>
                  {formatCurrency(salesReport.average_order_value)}
                </div>
              </div>
              <div className="admin-stat-icon orange">📊</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-header">
              <div>
                <div className="admin-stat-title">Productos Top</div>
                <div className="admin-stat-value">{salesReport.top_products?.length || 0}</div>
              </div>
              <div className="admin-stat-icon purple">🌟</div>
            </div>
          </div>
        </div>
      )}

      {/* Stats de Inventario */}
      {inventoryReport && (
        <>
          <div className="admin-table-container" style={{ marginBottom: '30px' }}>
            <div className="admin-table-header">
              <h2 className="admin-table-title">📦 Reporte de Inventario</h2>
            </div>
            <div style={{ padding: '20px' }}>
              <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '8px' }}>
                  <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '8px' }}>Total Productos</div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#1e293b' }}>
                    {inventoryReport?.total_products ?? 0}
                  </div>
                </div>
                <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '8px' }}>
                  <div style={{ fontSize: '14px', color: '#92400e', marginBottom: '8px' }}>Stock Bajo</div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#f59e0b' }}>
                    {inventoryReport?.low_stock_products ?? 0}
                  </div>
                </div>
                <div style={{ padding: '16px', background: '#fee2e2', borderRadius: '8px' }}>
                  <div style={{ fontSize: '14px', color: '#991b1b', marginBottom: '8px' }}>Sin Stock</div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#dc2626' }}>
                    {inventoryReport?.out_of_stock_products ?? 0}
                  </div>
                </div>
                <div style={{ padding: '16px', background: '#d1fae5', borderRadius: '8px' }}>
                  <div style={{ fontSize: '14px', color: '#065f46', marginBottom: '8px' }}>Valor Total</div>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: '#059669' }}>
                    {formatCurrency(inventoryReport?.total_inventory_value ?? inventoryReport?.total_value ?? 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Top Productos */}
      {salesReport && salesReport.top_products && salesReport.top_products.length > 0 && (
        <div className="admin-table-container">
          <div className="admin-table-header">
            <h2 className="admin-table-title">🌟 Productos Más Vendidos</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Producto</th>
                  <th>ID</th>
                  <th>Cantidad Vendida</th>
                  <th>Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {(salesReport.top_products || []).map((product, index) => (
                  <tr key={product.product_id}>
                    <td>
                      <strong>{index + 1}</strong>
                    </td>
                    <td>
                      <strong>{product.product_name || 'Sin nombre'}</strong>
                    </td>
                    <td>#{product.product_id}</td>
                    <td>
                      <span className="admin-badge info">{product.quantity_sold} unidades</span>
                    </td>
                    <td>
                      <strong style={{ color: '#059669' }}>{formatCurrency(product.revenue)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

