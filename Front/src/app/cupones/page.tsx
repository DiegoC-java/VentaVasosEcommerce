'use client';

import { useEffect, useState } from 'react';
import { getActiveCoupons, validateCoupon, formatDiscount, formatCouponConditions, type Coupon, type CouponValidationResult } from '@/services/couponService';
import Footer from '@/components/Footer';
import Link from 'next/link';

const SAVED_COUPON_KEY = 'chakana_saved_coupon';

export default function CuponesPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [inputVisible, setInputVisible] = useState(false);
  const [code, setCode] = useState('');
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [savedCoupon, setSavedCoupon] = useState<CouponValidationResult | null>(null);

  useEffect(() => {
    loadCoupons();
    const stored = localStorage.getItem(SAVED_COUPON_KEY);
    if (stored) {
      try { setSavedCoupon(JSON.parse(stored)); } catch {}
    }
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

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setValidating(true);
    setValidationError('');
    try {
      const result = await validateCoupon(code.trim(), 0);
      localStorage.setItem(SAVED_COUPON_KEY, JSON.stringify(result));
      setSavedCoupon(result);
      setCode('');
      setInputVisible(false);
    } catch {
      setValidationError('Código inválido o expirado. Intenta con otro.');
    } finally {
      setValidating(false);
    }
  };

  const handleRemoveCoupon = () => {
    localStorage.removeItem(SAVED_COUPON_KEY);
    setSavedCoupon(null);
  };

  return (
    <>
      <div className="page">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <Link href="/productos" className="text-blue-600 hover:underline">
              ← Volver a la tienda
            </Link>
          </div>

          <h1 className="text-3xl font-bold mb-4">Cupones de Descuento</h1>
          <p className="text-gray-600 mb-8">
            Aprovecha nuestros cupones y ahorra en tus compras
          </p>

          {/* Sección ingreso de código */}
          <div className="mb-8 border border-gray-200 rounded-xl p-6 bg-white shadow-sm">
            {savedCoupon ? (
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Cupón guardado</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono font-bold text-lg bg-gray-100 px-3 py-1 rounded-lg text-gray-800">
                      {savedCoupon.coupon.code}
                    </span>
                    <span className="text-green-600 font-semibold text-sm">
                      {formatDiscount(savedCoupon.coupon)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Se aplicará automáticamente en el checkout
                  </p>
                </div>
                <button
                  onClick={handleRemoveCoupon}
                  className="text-sm text-red-500 hover:text-red-700 font-medium border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Quitar cupón
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <p className="font-semibold text-gray-800">¿Tienes un código de cupón?</p>
                    <p className="text-sm text-gray-500">Ingrésalo y se guardará para usarlo en tu próxima compra</p>
                  </div>
                  <button
                    onClick={() => { setInputVisible(v => !v); setValidationError(''); }}
                    className="bg-gray-900 hover:bg-gray-700 text-white font-semibold py-2 px-5 rounded-lg transition-colors text-sm"
                  >
                    {inputVisible ? 'Cancelar' : 'Ingresar código'}
                  </button>
                </div>

                {inputVisible && (
                  <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-3 flex-wrap">
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="Ej: DESCUENTO20"
                      className="flex-1 min-w-[200px] border border-gray-300 rounded-lg px-4 py-2 font-mono text-sm focus:outline-none focus:border-gray-500 uppercase"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={validating || !code.trim()}
                      className="bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 text-gray-900 font-bold py-2 px-6 rounded-lg transition-colors text-sm"
                    >
                      {validating ? 'Validando...' : 'Aplicar'}
                    </button>
                  </form>
                )}

                {validationError && (
                  <p className="mt-2 text-sm text-red-600">{validationError}</p>
                )}
              </>
            )}
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-pulse text-gray-500">Cargando cupones...</div>
            </div>
          ) : coupons.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-600 text-lg">
                No hay cupones disponibles en este momento
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {coupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="coupon-card border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow bg-white"
                >
                  <div className="mb-4">
                    <div className="coupon-code-display bg-gradient-to-r from-blue-500 to-purple-600 text-white text-center py-3 px-4 rounded-lg font-mono text-xl font-bold">
                      {coupon.code}
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="text-2xl font-bold text-green-600 mb-2">
                      {formatDiscount(coupon)}
                    </div>
                    <div className="text-sm text-gray-600">
                      {formatCouponConditions(coupon)}
                    </div>
                  </div>

                  {coupon.usage_limit && (
                    <div className="mb-4 text-xs text-gray-500">
                      {coupon.used_count}/{coupon.usage_limit} usos
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{
                            width: `${(coupon.used_count / coupon.usage_limit) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => handleCopyCode(coupon.code)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                  >
                    {copiedCode === coupon.code ? '✓ Copiado!' : 'Copiar código'}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-3">Cómo usar tus cupones</h2>
            <ol className="list-decimal list-inside space-y-2 text-gray-700">
              <li>Copia el código del cupón que deseas usar</li>
              <li>Agrégalo usando el botón "Ingresar código" de arriba</li>
              <li>El cupón se aplicará automáticamente al hacer checkout</li>
            </ol>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
