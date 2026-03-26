'use client';

import { useEffect, useState } from 'react';
import { getActiveCoupons, formatDiscount, formatCouponConditions, type Coupon } from '@/services/couponService';
import Footer from '@/components/Footer';
import Link from 'next/link';

export default function CuponesPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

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

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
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
              <li>Agrega productos a tu carrito</li>
              <li>En el checkout, ingresa el código en el campo de cupón</li>
              <li>El descuento se aplicará automáticamente a tu compra</li>
            </ol>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
