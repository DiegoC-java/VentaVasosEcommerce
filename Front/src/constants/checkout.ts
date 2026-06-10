import { StepConfig } from '@/types/checkout';

export const CHECKOUT_STEPS: StepConfig[] = [
  { key: 'cart', label: 'Carrito', icon: '1' },
  { key: 'shipping', label: 'Envío', icon: '2' },
  { key: 'payment', label: 'Pago', icon: '3' },
  { key: 'confirmation', label: 'Confirmación', icon: '4' },
];

export const CHILE_REGIONS = [
  'Arica y Parinacota',
  'Tarapacá',
  'Antofagasta',
  'Atacama',
  'Coquimbo',
  'Valparaíso',
  'Metropolitana',
  "O'Higgins",
  'Maule',
  'Ñuble',
  'Biobío',
  'Araucanía',
  'Los Ríos',
  'Los Lagos',
  'Aysén',
  'Magallanes',
] as const;

export const SHIPPING_CONFIG = {
  freeShippingThreshold: 50000,
  defaultShippingCost: 5000,
  taxRate: 0.19,
} as const;

export const DEFAULT_COORDINATES = {
  latitude: -33.4489,
  longitude: -70.6693,
} as const;
