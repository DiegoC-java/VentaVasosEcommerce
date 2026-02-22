export default function ReportesAdminPage() {
  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Reportes y Analytics</h1>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon blue">📈</div>
          <div className="admin-stat-title">Ventas del Mes</div>
          <div className="admin-stat-value">Por implementar</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon green">📅</div>
          <div className="admin-stat-title">Productos Más Vendidos</div>
          <div className="admin-stat-value">Por implementar</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon orange">📊</div>
          <div className="admin-stat-title">Crecimiento</div>
          <div className="admin-stat-value">Por implementar</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon purple">🎯</div>
          <div className="admin-stat-title">Conversion Rate</div>
          <div className="admin-stat-value">Por implementar</div>
        </div>
      </div>

      <div className="admin-table-container" style={{ marginTop: '30px' }}>
        <div className="admin-empty">
          <div className="admin-empty-icon">📊</div>
          <div className="admin-empty-text">
            Módulo de Reportes y Estadísticas
          </div>
          <p style={{ color: '#64748b', marginTop: '16px' }}>
            Próximamente: Gráficos de ventas, reportes descargables en PDF/Excel, etc.
          </p>
        </div>
      </div>
    </>
  );
}
