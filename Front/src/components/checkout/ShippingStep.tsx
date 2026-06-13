'use client';

import { ShippingInfo, OrderTotals } from '@/types/checkout';
import { STORE_INFO } from '@/constants/checkout';
import { formatCLP } from '@/lib/formatters';

interface ShippingStepProps {
  shippingInfo: ShippingInfo;
  onChange: (info: ShippingInfo) => void;
  totals: OrderTotals;
  itemCount: number;
}

export function ShippingStep({ shippingInfo, onChange, totals, itemCount }: ShippingStepProps) {
  return (
    <div className="step-shipping">
      <h2 className="checkout-content-title">Retiro en tienda</h2>

      <div className="checkout-pickup-card">
        <div className="checkout-pickup-icon">🏪</div>
        <div className="checkout-pickup-details">
          <h3 className="checkout-pickup-name">{STORE_INFO.name}</h3>
          <p className="checkout-pickup-address">{STORE_INFO.address}</p>
          <p className="checkout-pickup-hours">{STORE_INFO.hours}</p>
          <p className="checkout-pickup-phone">{STORE_INFO.phone}</p>
        </div>
      </div>

      <div className="checkout-form-group" style={{ marginTop: '1.25rem' }}>
        <label htmlFor="notes" className="checkout-form-label">
          Notas para el retiro (opcional)
        </label>
        <textarea
          id="notes"
          className="checkout-form-textarea"
          value={shippingInfo.notes}
          onChange={(e) => onChange({ ...shippingInfo, notes: e.target.value })}
          placeholder="Ej: Avísenme por WhatsApp antes de ir, vengo en la tarde, etc."
          rows={3}
        />
      </div>

      <div className="checkout-shipping-summary">
        <h3>Resumen del pedido</h3>
        <p>
          {itemCount} producto{itemCount !== 1 ? 's' : ''} • Total:{' '}
          {formatCLP(totals.total)}
        </p>
        <p className="checkout-free-badge">Retiro sin costo de envío</p>
      </div>
    </div>
  );
}
