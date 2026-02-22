'use client';

import Link from 'next/link';

export default function QuickActions() {
  const actions = [
    {
      title: 'Crear Producto',
      description: 'Agregar un nuevo producto al catálogo',
      icon: '➕',
      href: '/admin/productos/nuevo',
      color: 'blue',
    },
    {
      title: 'Ver Órdenes',
      description: 'Gestionar órdenes pendientes',
      icon: '📋',
      href: '/admin/ordenes',
      color: 'green',
    },
    {
      title: 'Gestionar Stock',
      description: 'Actualizar inventario de productos',
      icon: '📊',
      href: '/admin/productos?filter=low-stock',
      color: 'orange',
    },
    {
      title: 'Ver Reportes',
      description: 'Analizar ventas y estadísticas',
      icon: '📈',
      href: '/admin/reportes',
      color: 'purple',
    },
  ];

  return (
    <div className="admin-table-container" style={{ marginBottom: '30px' }}>
      <div className="admin-table-header">
        <h2 className="admin-table-title">Acciones Rápidas</h2>
      </div>
      <div style={{ padding: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              style={{
                display: 'flex',
                flexDirection: 'column',
                padding: '20px',
                border: '2px solid #e2e8f0',
                borderRadius: '12px',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
              className="quick-action-card"
            >
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>{action.icon}</div>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1e293b', margin: '0 0 8px 0' }}>
                {action.title}
              </h3>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
                {action.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
      <style jsx>{`
        .quick-action-card:hover {
          border-color: #3b82f6;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }
      `}</style>
    </div>
  );
}
