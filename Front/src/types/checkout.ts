export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
}

export type CheckoutStep = 'cart' | 'payment' | 'confirmation';

export interface StepConfig {
  key: CheckoutStep;
  label: string;
  icon: string;
}

export interface OrderTotals {
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
}
