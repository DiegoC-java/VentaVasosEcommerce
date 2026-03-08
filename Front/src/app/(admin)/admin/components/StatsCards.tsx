'use client';

import { useEffect, useState } from 'react';
import { getAdminStats, AdminStats } from '@/services/adminService';

export default function StatsCards() {
  const [stats, setStats] = useState<AdminStats>({
    totalProducts: 0,
    lowStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
    revenueThisMonth: 0,
    ordersThisMonth: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminStats();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setError('Error al cargar las estadísticas');
    } finally {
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

  if (error) {
    return (
      <div className="admin-error" style={{ padding: '20px', background: '#fee', borderRadius: '8px', color: '#c33' }}>
        {error}
        <button onClick={fetchStats} style={{ marginLeft: '10px', padding: '5px 15px' }}>
          Reintentar
        </button>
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
              {formatCurrency(stats.revenueThisMonth || 0)}
            </div>
          </div>
          <div className="admin-stat-icon green">💰</div>
        </div>
        <div className="admin-stat-change">
          Total: {formatCurrency(stats.totalRevenue)}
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
