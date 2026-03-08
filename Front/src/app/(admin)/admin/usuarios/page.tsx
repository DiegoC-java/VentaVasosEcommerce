'use client';

import { useState, useEffect } from 'react';
import { 
  getAllUsers, 
  User, 
  UserFilters, 
  updateUserRole, 
  toggleUserStatus,
  deleteUser 
} from '@/services/adminService';

export default function UsuariosAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterActive, setFilterActive] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    fetchUsers();
  }, [filterRole, filterActive]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const filters: UserFilters = {
        role: filterRole || undefined,
        is_active: filterActive,
        search: searchTerm || undefined,
      };
      const data = await getAllUsers(filters);
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchUsers();
  };

  const handleUpdateRole = async (userId: number, newRole: User['role']) => {
    if (!confirm(`¿Cambiar rol del usuario a: ${newRole}?`)) {
      return;
    }

    try {
      await updateUserRole(userId, newRole);
      alert('Rol actualizado exitosamente');
      fetchUsers();
    } catch (error: any) {
      console.error('Error updating role:', error);
      alert(error.message || 'Error al actualizar el rol');
    }
  };

  const handleToggleStatus = async (userId: number, currentStatus: boolean) => {
    const action = currentStatus ? 'desactivar' : 'activar';
    if (!confirm(`¿Está seguro de ${action} este usuario?`)) {
      return;
    }

    try {
      await toggleUserStatus(userId, !currentStatus);
      alert(`Usuario ${action}do exitosamente`);
      fetchUsers();
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      alert(error.message || 'Error al actualizar el estado del usuario');
    }
  };

  const handleDelete = async (userId: number) => {
    if (!confirm('¿Está seguro de eliminar este usuario? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      await deleteUser(userId);
      alert('Usuario eliminado exitosamente');
      fetchUsers();
    } catch (error: any) {
      console.error('Error deleting user:', error);
      alert(error.message || 'Error al eliminar el usuario');
    }
  };

  const getRoleBadge = (role: string) => {
    const roleMap: Record<string, { label: string; className: string }> = {
      admin: { label: 'Admin', className: 'danger' },
      driver: { label: 'Conductor', className: 'info' },
      customer: { label: 'Cliente', className: 'success' },
    };

    const roleInfo = roleMap[role] || { label: role, className: 'info' };
    return <span className={`admin-badge ${roleInfo.className}`}>{roleInfo.label}</span>;
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="admin-badge success">Activo</span>
    ) : (
      <span className="admin-badge danger">Inactivo</span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const filteredUsers = users.filter((user) => {
    if (!searchTerm) return true;
    return (
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.phone && user.phone.includes(searchTerm))
    );
  });

  const stats = {
    total: users.length,
    admins: users.filter((u) => u.role === 'admin').length,
    drivers: users.filter((u) => u.role === 'driver').length,
    customers: users.filter((u) => u.role === 'customer').length,
  };

  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Gestión de Usuarios</h1>
        <div className="admin-header-actions">
          <button className="admin-btn admin-btn-secondary" onClick={fetchUsers}>
            🔄 Refrescar
          </button>
        </div>
      </div>

      {/* Stats Rápidas */}
      <div className="admin-stats-grid" style={{ marginBottom: '30px' }}>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Total Usuarios</div>
          <div className="admin-stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Administradores</div>
          <div className="admin-stat-value">{stats.admins}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Conductores</div>
          <div className="admin-stat-value">{stats.drivers}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-title">Clientes</div>
          <div className="admin-stat-value">{stats.customers}</div>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="admin-table-container">
        <div className="admin-table-header">
          <h2 className="admin-table-title">Usuarios ({filteredUsers.length})</h2>
          <div className="admin-table-search">
            <input
              type="text"
              placeholder="Buscar por nombre, email o teléfono..."
              className="admin-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <select
              className="admin-form-select"
              style={{ width: '150px' }}
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
            >
              <option value="">Todos los roles</option>
              <option value="admin">Admin</option>
              <option value="driver">Conductor</option>
              <option value="customer">Cliente</option>
            </select>
            <select
              className="admin-form-select"
              style={{ width: '150px' }}
              value={filterActive === undefined ? '' : filterActive.toString()}
              onChange={(e) => setFilterActive(e.target.value === '' ? undefined : e.target.value === 'true')}
            >
              <option value="">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
            <button className="admin-btn admin-btn-primary" onClick={handleSearch}>
              🔍 Buscar
            </button>
          </div>
        </div>

        {loading ? (
          <div className="admin-loading">Cargando usuarios...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">👥</div>
            <div className="admin-empty-text">
              {searchTerm || filterRole || filterActive !== undefined
                ? 'No se encontraron usuarios con los filtros aplicados'
                : 'No hay usuarios registrados'}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>#{user.id}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{user.name}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '13px', color: '#64748b' }}>
                        {user.email}
                      </div>
                    </td>
                    <td>{user.phone || '-'}</td>
                    <td>{getRoleBadge(user.role)}</td>
                    <td>{getStatusBadge(user.is_active)}</td>
                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                      {formatDate(user.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <select
                          className="admin-form-select admin-btn-sm"
                          value={user.role}
                          onChange={(e) => handleUpdateRole(user.id, e.target.value as User['role'])}
                          style={{ padding: '4px 8px', fontSize: '13px' }}
                        >
                          <option value="customer">Cliente</option>
                          <option value="driver">Conductor</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button
                          className={`admin-btn admin-btn-sm ${user.is_active ? 'admin-btn-warning' : 'admin-btn-success'}`}
                          onClick={() => handleToggleStatus(user.id, user.is_active)}
                        >
                          {user.is_active ? '🔒 Desactivar' : '✓ Activar'}
                        </button>
                        <button
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDelete(user.id)}
                        >
                          🗑️
                        </button>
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

