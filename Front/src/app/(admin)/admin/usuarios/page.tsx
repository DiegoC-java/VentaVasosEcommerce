export default function UsuariosAdminPage() {
  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Gestión de Usuarios</h1>
      </div>

      <div className="admin-table-container">
        <div className="admin-empty">
          <div className="admin-empty-icon">👥</div>
          <div className="admin-empty-text">
            Módulo de Gestión de Usuarios
          </div>
          <p style={{ color: '#64748b', marginTop: '16px' }}>
            Próximamente: Ver usuarios, editar roles, bloquear cuentas, etc.
          </p>
        </div>
      </div>
    </>
  );
}
