export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
}

export type CheckoutStep = 'cart' | 'shipping' | 'payment' | 'confirmation';

export interface ShippingInfo {
  address: string;
  city: string;
  region: string;
  notes: string;
}

export interface StepConfig {
  key: CheckoutStep;
  label: string;
  icon: string;
}

export interface OrderTotals {
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
}
