'use client';

import { useState } from 'react';
import { validateCoupon, formatDiscount, type CouponValidationResult } from '@/services/couponService';

interface CouponInputProps {
  subtotal: number;
  productIds?: number[];
  onCouponApplied: (result: CouponValidationResult) => void;
  onCouponRemoved: () => void;
}

/**
 * CouponInput - Componente para ingresar y validar cupones de descuento
 * Usado en el checkout para aplicar descuentos
 */
export function CouponInput({ subtotal, productIds, onCouponApplied, onCouponRemoved }: CouponInputProps) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);

  const handleApplyCoupon = async () => {
    if (!code.trim()) {
      setError('Ingresa un código de cupón');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await validateCoupon(code, subtotal, productIds);
      setAppliedCoupon(result);
      onCouponApplied(result);
      setCode('');
    } catch (err: any) {
      setError(err.message || 'Cupón inválido o expirado');
      setAppliedCoupon(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCode('');
    setError('');
    onCouponRemoved();
  };

  return (
    <div className="coupon-section">
      {!appliedCoupon ? (
        <>
          <div className="coupon-input-group">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Código de cupón"
              className="coupon-input"
              disabled={loading}
              maxLength={50}
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              disabled={loading || !code.trim()}
              className="coupon-apply-btn"
            >
              {loading ? 'Validando...' : 'Aplicar'}
            </button>
          </div>

          {error && (
            <div className="coupon-error">
              {error}
            </div>
          )}
        </>
      ) : (
        <div className="coupon-applied">
          <div className="coupon-applied-info">
            <span className="coupon-code-badge">{appliedCoupon.coupon.code}</span>
            <span className="coupon-discount-text">
              {formatDiscount(appliedCoupon.coupon)}
            </span>
            <span className="coupon-amount">
              -${appliedCoupon.discount_amount.toLocaleString('es-CL')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemoveCoupon}
            className="coupon-remove-btn"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
