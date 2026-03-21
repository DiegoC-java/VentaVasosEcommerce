'use client';

import Link from 'next/link';
import { CartItem, OrderTotals } from '@/types/checkout';
import { formatCLP } from '@/lib/formatters';

interface CartStepProps {
  cartItems: CartItem[];
  totals: OrderTotals;
}

export function CartStep({ cartItems, totals }: CartStepProps) {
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
          <div className="checkout-item-placeholder">📦</div>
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
