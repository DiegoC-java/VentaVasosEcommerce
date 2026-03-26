'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface AdminSidebarProps {
  usuario: {
    nombre: string;
    email: string;
  };
}

export default function AdminSidebar({ usuario }: AdminSidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: '📊' },
    { href: '/admin/productos', label: 'Productos', icon: '📦' },
    { href: '/admin/ordenes', label: 'Órdenes', icon: '🛒' },
    { href: '/admin/usuarios', label: 'Usuarios', icon: '👥' },
    { href: '/admin/envios', label: 'Envíos', icon: '🚚' },
    { href: '/admin/cupones', label: 'Cupones', icon: '🎟️' },
    { href: '/admin/reportes', label: 'Reportes', icon: '📈' },
  ];

  const isActive = (href: string) => {
    if (href === '/admin') {
      return pathname === href;
    }
    return pathname?.startsWith(href);
  };

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-header">
        <h1 className="admin-sidebar-title">
          🎯 Panel Admin
          <span className="admin-sidebar-badge">PRO</span>
        </h1>
        <div style={{ marginTop: '8px', fontSize: '13px', opacity: 0.7 }}>
          {usuario.nombre}
        </div>
      </div>

      <nav className="admin-nav">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`admin-nav-item ${isActive(item.href) ? 'active' : ''}`}
          >
            <span className="admin-nav-icon">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div style={{ padding: '20px', marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <Link href="/" className="admin-nav-item">
          <span className="admin-nav-icon">🏠</span>
          Volver a la Tienda
        </Link>
      </div>
    </aside>
  );
}
