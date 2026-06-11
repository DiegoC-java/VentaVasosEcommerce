'use client';

import { useEffect, useState } from 'react';
import {
  clearCoupons,
  createCoupon,
  deleteCoupon,
  formatDiscount,
  getAdminCoupons,
  setCouponPublic,
  type Coupon,
  type CreateCouponRequest,
} from '@/services/couponService';

type CouponFormState = Omit<CreateCouponRequest, 'min_purchase_amount'> & {
  min_purchase_amount?: number;
};

export default function CuponesAdminPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [expiryDate, setExpiryDate] = useState('');

  const [form, setForm] = useState<CouponFormState>({
    code: '',
    discount_type: 'PERCENTAGE',
    discount_value: 10,
    target_material: '',
    min_purchase_amount: undefined,
    is_active: true,
  });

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
      const data = await getAdminCoupons();
      setCoupons(data);
    } catch (err) {
      console.error('Error loading coupons:', err);
    } finally {
      setLoading(false);
    }
  };

  const onInputChange = (
    field: keyof CouponFormState,
    value: string | number | boolean | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateCoupon = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.code.trim()) {
      setError('El codigo del cupon es obligatorio');
      return;
    }

    if (form.discount_value <= 0) {
      setError('El valor del descuento debe ser mayor a 0');
      return;
    }

    if (form.discount_type === 'PERCENTAGE' && form.discount_value > 100) {
      setError('El descuento porcentual no puede ser mayor a 100');
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateCouponRequest = {
        ...form,
        min_purchase_amount: form.min_purchase_amount ?? 0,
        target_material: form.target_material?.trim() || undefined,
        valid_until: expiryDate ? `${expiryDate}T23:59:59Z` : undefined,
      };

      await createCoupon(payload);
      setSuccess(`Cupon ${form.code.toUpperCase()} creado correctamente`);
      setForm({
        code: '',
        discount_type: 'PERCENTAGE',
        discount_value: 10,
        target_material: '',
        min_purchase_amount: undefined,
        is_active: true,
      });
      setExpiryDate('');
      await loadCoupons();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo crear el cupon';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCoupon = async (coupon: Coupon) => {
    if (!window.confirm(`Seguro que quieres borrar el cupon ${coupon.code}?`)) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      await deleteCoupon(coupon.id);
      setSuccess(`Cupon ${coupon.code} eliminado correctamente`);
      await loadCoupons();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo eliminar el cupon';
      setError(message);
    }
  };

  const handleTogglePublic = async (coupon: Coupon) => {
    setError(null);
    setSuccess(null);
    try {
      await setCouponPublic(coupon.id, !coupon.is_public);
      setSuccess(`Cupon ${coupon.code} ${!coupon.is_public ? 'publicado' : 'ocultado'} correctamente`);
      await loadCoupons();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo actualizar el cupon';
      setError(message);
    }
  };

  const handleClearCoupons = async () => {
    if (!window.confirm('Seguro que quieres vaciar todos los cupones? Esta accion no se puede deshacer.')) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const result = await clearCoupons();
      setSuccess(`Se vaciaron ${result.deleted_count} cupon(es)`);
      await loadCoupons();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudieron vaciar los cupones';
      setError(message);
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
          Total de cupones: {coupons.length}
        </p>
      </div>

      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={handleClearCoupons}
          className="admin-btn bg-red-600 text-white hover:bg-red-700"
        >
          Vaciar cupones
        </button>
      </div>

      <div className="admin-card mb-6">
        <h2 className="text-xl font-semibold mb-4">Crear nuevo cupon</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-700">
            {success}
          </div>
        )}

        <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Codigo</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => onInputChange('code', e.target.value.toUpperCase())}
              placeholder="Ej: CUPON2026"
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de descuento</label>
            <select
              value={form.discount_type}
              onChange={(e) => onInputChange('discount_type', e.target.value as 'PERCENTAGE' | 'FIXED')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="PERCENTAGE">Porcentaje</option>
              <option value="FIXED">Monto fijo</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Valor ({form.discount_type === 'PERCENTAGE' ? '%' : '$'})
            </label>
            <input
              type="number"
              min={0}
              max={form.discount_type === 'PERCENTAGE' ? 100 : undefined}
              step="0.01"
              value={form.discount_value}
              onChange={(e) => onInputChange('discount_value', Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Material objetivo (opcional)</label>
            <select
              value={form.target_material || ''}
              onChange={(e) => onInputChange('target_material', e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">Todos los materiales</option>
              <option value="VIDRIO">Vidrio</option>
              <option value="PLASTICO">Plastico</option>
              <option value="CARTON">Carton</option>
              <option value="ACRILICO">Acrilico</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Compra minima</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.min_purchase_amount ?? ''}
              onChange={(e) =>
                onInputChange(
                  'min_purchase_amount',
                  e.target.value === '' ? undefined : Number(e.target.value)
                )
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
              placeholder="Sin mínimo"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Limite de usos (opcional)</label>
            <input
              type="number"
              min={1}
              value={form.usage_limit ?? ''}
              onChange={(e) => onInputChange('usage_limit', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
              placeholder="Sin limite"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de vencimiento (opcional)</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="admin-btn admin-btn-primary"
            >
              {submitting ? 'Creando...' : 'Crear cupon'}
            </button>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Valor</th>
                <th>Material</th>
                <th>Compra Mínima</th>
                <th>Usos</th>
                <th>Válido Hasta</th>
                <th>Estado</th>
                <th>Visibilidad</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-gray-500">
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
                    <td>{coupon.target_material || 'Todos'}</td>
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
                    <td>
                      <span
                        className={`badge ${
                          coupon.is_public ? 'badge-success' : 'badge-danger'
                        }`}
                      >
                        {coupon.is_public ? 'Publico' : 'Privado'}
                      </span>
                    </td>
                    <td className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePublic(coupon)}
                        className={`admin-btn ${coupon.is_public ? 'bg-[#374151] text-white hover:bg-[#111827]' : 'bg-[#FACC15] text-[#000000] hover:bg-[#EAB308]'}`}
                      >
                        {coupon.is_public ? 'Ocultar' : 'Publicar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(coupon)}
                        className="admin-btn bg-red-600 text-white hover:bg-red-700"
                      >
                        Borrar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
