'use client';

import Link from 'next/link';

export default function QuickActions() {
  const actions = [
    {
      title: 'Crear Producto',
      description: 'Agregar un nuevo producto al catálogo',
      href: '/admin/productos',
    },
    {
      title: 'Ver Órdenes',
      description: 'Gestionar órdenes pendientes',
      href: '/admin/ordenes',
    },
    {
      title: 'Gestionar Stock',
      description: 'Actualizar inventario de productos',
      href: '/admin/productos?filter=low-stock',
    },
    {
      title: 'Ver Reportes',
      description: 'Analizar ventas y estadísticas',
      href: '/admin/reportes',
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
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
                backgroundColor: '#FFFFFF',
              }}
              className="quick-action-card"
            >
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>
                {action.title}
              </h3>
              <p style={{ fontSize: '14px', color: '#6B7280', margin: 0 }}>
                {action.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
      <style jsx>{`
        .quick-action-card:hover {
          border-color: #FACC15;
          box-shadow: 0 4px 12px rgba(250, 204, 21, 0.15);
        }
      `}</style>
    </div>
  );
}
