'use client';

import { useEffect, useState } from 'react';

interface Stats {
  totalProducts: number;
  lowStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  totalUsers: number;
}

export default function StatsCards() {
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    lowStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // TODO: Implementar llamadas reales a las APIs
      // Por ahora usamos datos de ejemplo
      setTimeout(() => {
        setStats({
          totalProducts: 124,
          lowStockProducts: 8,
          totalOrders: 356,
          pendingOrders: 12,
          totalRevenue: 8450000,
          totalUsers: 1248,
        });
        setLoading(false);
      }, 500);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <div>Cargando estadísticas...</div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(amount);
  };

  return (
    <div className="admin-stats-grid">
      {/* Total Productos */}
      <div className="admin-stat-card">
        <div className="admin-stat-header">
          <div>
            <div className="admin-stat-title">Total Productos</div>
            <div className="admin-stat-value">{stats.totalProducts}</div>
          </div>
          <div className="admin-stat-icon blue">📦</div>
        </div>
        <div className="admin-stat-change positive">
          +12% desde el mes pasado
        </div>
      </div>

      {/* Órdenes Pendientes */}
      <div className="admin-stat-card">
        <div className="admin-stat-header">
          <div>
            <div className="admin-stat-title">Órdenes Pendientes</div>
            <div className="admin-stat-value">{stats.pendingOrders}</div>
          </div>
          <div className="admin-stat-icon orange">⏳</div>
        </div>
        <div className="admin-stat-change">
          {stats.totalOrders} órdenes totales
        </div>
      </div>

      {/* Ingresos Mensuales */}
      <div className="admin-stat-card">
        <div className="admin-stat-header">
          <div>
            <div className="admin-stat-title">Ingresos del Mes</div>
            <div className="admin-stat-value" style={{ fontSize: '24px' }}>
              {formatCurrency(stats.totalRevenue)}
            </div>
          </div>
          <div className="admin-stat-icon green">💰</div>
        </div>
        <div className="admin-stat-change positive">
          +8.3% vs mes anterior
        </div>
      </div>

      {/* Stock Bajo */}
      <div className="admin-stat-card">
        <div className="admin-stat-header">
          <div>
            <div className="admin-stat-title">Stock Bajo</div>
            <div className="admin-stat-value">{stats.lowStockProducts}</div>
          </div>
          <div className="admin-stat-icon purple">⚠️</div>
        </div>
        <div className="admin-stat-change" style={{ color: '#f97316' }}>
          Requiere atención
        </div>
      </div>
    </div>
  );
}
