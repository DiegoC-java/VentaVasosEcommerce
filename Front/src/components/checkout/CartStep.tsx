'use client';

import Link from 'next/link';
import { CartItem, OrderTotals } from '@/types/checkout';
import { formatCLP } from '@/lib/formatters';
import { CouponInput } from '@/components/CouponInput';
import type { CouponValidationResult } from '@/services/couponService';

interface CartStepProps {
  cartItems: CartItem[];
  totals: OrderTotals;
  onCouponApplied?: (result: CouponValidationResult) => void;
  onCouponRemoved?: () => void;
}

export function CartStep({ cartItems, totals, onCouponApplied, onCouponRemoved }: CartStepProps) {
  const productIds = cartItems
    .map((item) => Number(item.id))
    .filter((id) => Number.isInteger(id) && id > 0);

  if (cartItems.length === 0) {
    return (
      <div className="step-cart">
        <h2 className="checkout-content-title">Revisa tu carrito</h2>
        <div className="checkout-empty">
          <p>Tu carrito está vacío</p>
          <Link href="/productos" className="checkout-btn checkout-btn-primary">
            Ir a la tienda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="step-cart">
      <h2 className="checkout-content-title">Revisa tu carrito</h2>
      
      <div className="checkout-cart-list">
        {cartItems.map((item) => (
          <CartItemRow key={item.id} item={item} />
        ))}
      </div>

      {/* Cupón de descuento */}
      {onCouponApplied && onCouponRemoved && (
        <div className="my-6">
          <h3 className="text-lg font-semibold mb-3">¿Tienes un cupón?</h3>
          <CouponInput
            subtotal={totals.subtotal}
            productIds={productIds}
            onCouponApplied={onCouponApplied}
            onCouponRemoved={onCouponRemoved}
          />
        </div>
      )}

      <OrderSummary totals={totals} />
    </div>
  );
}

function CartItemRow({ item }: { item: CartItem }) {
  return (
    <div className="checkout-cart-item">
      <div className="checkout-item-image">
        {item.imagenUrl ? (
          <img src={item.imagenUrl} alt={item.nombre} />
        ) : (
          <div className="checkout-item-placeholder">IMG</div>
        )}
      </div>
      <div className="checkout-item-details">
        <h3 className="checkout-item-name">{item.nombre}</h3>
        <p className="checkout-item-qty">Cantidad: {item.cantidad}</p>
      </div>
      <div className="checkout-item-price">
        {formatCLP(item.precio * item.cantidad)}
      </div>
    </div>
  );
}

function OrderSummary({ totals }: { totals: OrderTotals }) {
  return (
    <div className="checkout-summary-box">
      <div className="checkout-summary-row">
        <span>Subtotal</span>
        <span>{formatCLP(totals.subtotal)}</span>
      </div>
      {totals.discount > 0 && (
        <div className="checkout-summary-row discount">
          <span>Descuento</span>
          <span className="text-green-600">-{formatCLP(totals.discount)}</span>
        </div>
      )}
      <div className="checkout-summary-row">
        <span>IVA (19%)</span>
        <span>{formatCLP(totals.tax)}</span>
      </div>
      <div className="checkout-summary-row">
        <span>Envío</span>
        <span className={totals.shipping === 0 ? 'checkout-summary-free' : ''}>
          {totals.shipping === 0 ? '¡Gratis!' : formatCLP(totals.shipping)}
        </span>
      </div>
      <div className="checkout-summary-row total">
        <span>Total</span>
        <span>{formatCLP(totals.total)}</span>
      </div>
    </div>
  );
}
