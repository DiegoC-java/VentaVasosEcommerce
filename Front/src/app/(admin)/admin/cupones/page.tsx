'use client';

import { useEffect, useState } from 'react';
import { getActiveCoupons, formatDiscount, type Coupon } from '@/services/couponService';

export default function CuponesAdminPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'Sin limite';
    const date = new Date(dateString);
    return Number.isNaN(date.getTime()) ? 'Fecha invalida' : date.toLocaleDateString('es-CL');
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      const data = await getActiveCoupons();
      setCoupons(data);
    } catch (err) {
      console.error('Error loading coupons:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-card">
        <div className="text-center py-8 text-gray-500">Cargando cupones...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1 className="admin-title">Gestión de Cupones</h1>
        <p className="admin-subtitle">
          Total de cupones activos: {coupons.length}
        </p>
      </div>

      <div className="admin-card">
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Valor</th>
                <th>Compra Mínima</th>
                <th>Usos</th>
                <th>Válido Hasta</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    No hay cupones disponibles
                  </td>
                </tr>
              ) : (
                coupons.map((coupon) => (
                  <tr key={coupon.id}>
                    <td className="font-mono font-bold text-blue-600">
                      {coupon.code}
                    </td>
                    <td>
                      <span className={`badge ${coupon.discount_type === 'PERCENTAGE' ? 'badge-success' : 'badge-info'}`}>
                        {coupon.discount_type}
                      </span>
                    </td>
                    <td>{formatDiscount(coupon)}</td>
                    <td>${Number(coupon.min_purchase_amount ?? 0).toLocaleString('es-CL')}</td>
                    <td>
                      {coupon.used_count}
                      {coupon.usage_limit && ` / ${coupon.usage_limit}`}
                    </td>
                    <td>
                      {formatDate(coupon.valid_until)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          coupon.is_active ? 'badge-success' : 'badge-danger'
                        }`}
                      >
                        {coupon.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-2">Nota</h2>
        <p className="text-sm text-gray-700">
          La gestión completa de cupones (crear, editar, eliminar) se puede agregar en una futura iteración.
          Actualmente puedes gestionar cupones directamente en la base de datos.
        </p>
      </div>
    </div>
  );
}
