export default function EnviosAdminPage() {
  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Gestión de Envíos</h1>
      </div>

      <div className="admin-table-container">
        <div className="admin-empty">
          <div className="admin-empty-icon">🚚</div>
          <div className="admin-empty-text">
            Módulo de Tracking y Envíos
          </div>
          <p style={{ color: '#64748b', marginTop: '16px' }}>
            Próximamente: Tracking en tiempo real, integración con couriers, etc.
          </p>
        </div>
      </div>
    </>
  );
}
