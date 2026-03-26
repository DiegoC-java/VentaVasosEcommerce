'use client';

import { CartItem, ShippingInfo, OrderTotals } from '@/types/checkout';
import { formatCLP } from '@/lib/formatters';

interface PaymentStepProps {
  cartItems: CartItem[];
  shippingInfo: ShippingInfo;
  totals: OrderTotals;
}

export function PaymentStep({ cartItems, shippingInfo, totals }: PaymentStepProps) {
  return (
    <div className="step-payment">
      <h2 className="checkout-content-title">Confirmar y Pagar</h2>
      
      <div className="checkout-review">
        <ShippingReview shippingInfo={shippingInfo} />
        <ProductsReview cartItems={cartItems} />
        <TotalsReview totals={totals} />
        <PaymentMethod />
      </div>
    </div>
  );
}

function ShippingReview({ shippingInfo }: { shippingInfo: ShippingInfo }) {
  return (
    <div className="checkout-review-section">
      <h3 className="checkout-review-title">📦 Dirección de envío</h3>
      <p className="checkout-review-text">{shippingInfo.address}</p>
      <p className="checkout-review-text">
        {shippingInfo.city}, {shippingInfo.region}
      </p>
      {shippingInfo.notes && (
        <p className="checkout-review-text checkout-review-notes">
          Notas: {shippingInfo.notes}
        </p>
      )}
    </div>
  );
}

function ProductsReview({ cartItems }: { cartItems: CartItem[] }) {
  return (
    <div className="checkout-review-section">
      <h3 className="checkout-review-title">🛒 Productos ({cartItems.length})</h3>
      {cartItems.map((item) => (
        <div key={item.id} className="checkout-review-item">
          <span>
            {item.nombre} x{item.cantidad}
          </span>
          <span>{formatCLP(item.precio * item.cantidad)}</span>
        </div>
      ))}
    </div>
  );
}

function TotalsReview({ totals }: { totals: OrderTotals }) {
  return (
    <div className="checkout-review-section checkout-review-totals">
      <div className="checkout-review-item">
        <span>Subtotal</span>
        <span>{formatCLP(totals.subtotal)}</span>
      </div>
      <div className="checkout-review-item">
        <span>IVA (19%)</span>
        <span>{formatCLP(totals.tax)}</span>
      </div>
      <div className="checkout-review-item">
        <span>Envío</span>
        <span>
          {totals.shipping === 0 ? '¡Gratis!' : formatCLP(totals.shipping)}
        </span>
      </div>
      <div className="checkout-review-item total">
        <span>Total a pagar</span>
        <span>{formatCLP(totals.total)}</span>
      </div>
    </div>
  );
}

function PaymentMethod() {
  return (
    <div className="checkout-payment-section">
      <h3 className="checkout-review-title">💳 Método de pago</h3>
      <div className="checkout-payment-option">
        <input type="radio" checked readOnly id="mercadopago" />
        <label htmlFor="mercadopago" className="checkout-payment-label">
          <strong>Mercado Pago</strong>
          <span>Tarjetas de crédito, débito, efectivo y más</span>
        </label>
      </div>
      <div className="checkout-payment-info">
        <p>Serás redirigido a Mercado Pago para completar tu pago de forma segura.</p>
      </div>
    </div>
  );
}
