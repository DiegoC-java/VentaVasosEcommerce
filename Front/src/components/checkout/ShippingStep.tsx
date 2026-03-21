'use client';

import { ShippingInfo, OrderTotals } from '@/types/checkout';
import { CHILE_REGIONS } from '@/constants/checkout';
import { formatCLP } from '@/lib/formatters';

interface ShippingStepProps {
  shippingInfo: ShippingInfo;
  onChange: (info: ShippingInfo) => void;
  totals: OrderTotals;
  itemCount: number;
}

export function ShippingStep({ shippingInfo, onChange, totals, itemCount }: ShippingStepProps) {
  const handleChange = (field: keyof ShippingInfo) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    onChange({ ...shippingInfo, [field]: e.target.value });
  };

  return (
    <div className="step-shipping">
      <h2 className="checkout-content-title">Información de Envío</h2>
      
      <div className="checkout-shipping-form">
        <div className="checkout-form-group">
          <label htmlFor="address" className="checkout-form-label">
            Dirección *
          </label>
          <input
            id="address"
            type="text"
            className="checkout-form-input"
            value={shippingInfo.address}
            onChange={handleChange('address')}
            placeholder="Ej: Av. Principal 123, Depto 45"
          />
        </div>

        <div className="checkout-form-row">
          <div className="checkout-form-group">
            <label htmlFor="city" className="checkout-form-label">
              Ciudad *
            </label>
            <input
              id="city"
              type="text"
              className="checkout-form-input"
              value={shippingInfo.city}
              onChange={handleChange('city')}
              placeholder="Ej: Santiago"
            />
          </div>

          <div className="checkout-form-group">
            <label htmlFor="region" className="checkout-form-label">
              Región
            </label>
            <select
              id="region"
              className="checkout-form-select"
              value={shippingInfo.region}
              onChange={handleChange('region')}
            >
              {CHILE_REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="checkout-form-group">
          <label htmlFor="notes" className="checkout-form-label">
            Notas de entrega (opcional)
          </label>
          <textarea
            id="notes"
            className="checkout-form-textarea"
            value={shippingInfo.notes}
            onChange={handleChange('notes')}
            placeholder="Ej: Tocar timbre, dejar con conserje, etc."
            rows={3}
          />
        </div>
      </div>

      <ShippingSummary totals={totals} itemCount={itemCount} />
    </div>
  );
}

function ShippingSummary({ totals, itemCount }: { totals: OrderTotals; itemCount: number }) {
  return (
    <div className="checkout-shipping-summary">
      <h3>Resumen del pedido</h3>
      <p>
        {itemCount} producto{itemCount !== 1 ? 's' : ''} • Total: {formatCLP(totals.total)}
      </p>
      {totals.shipping === 0 && (
        <p className="checkout-free-badge">
          🎉 ¡Envío gratis por compra mayor a $50.000!
        </p>
      )}
    </div>
  );
}
