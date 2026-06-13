import { StepConfig } from '@/types/checkout';

export const CHECKOUT_STEPS: StepConfig[] = [
  { key: 'cart', label: 'Carrito', icon: '1' },
  { key: 'shipping', label: 'Retiro', icon: '2' },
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

// Solo despacho: retiro en tienda sin costo
export const SHIPPING_CONFIG = {
  taxRate: 0.19,
} as const;

// Coordenadas y datos de la tienda — configurar vía NEXT_PUBLIC_STORE_* en .env
export const STORE_INFO = {
  name: process.env.NEXT_PUBLIC_STORE_NAME || 'Chakana Glass',
  address: process.env.NEXT_PUBLIC_STORE_ADDRESS || 'Copiapó, Atacama',
  hours: process.env.NEXT_PUBLIC_STORE_HOURS || 'Lunes a Viernes 9:00-18:00',
  phone: process.env.NEXT_PUBLIC_STORE_PHONE || '+56 9 XXXX XXXX',
  latitude: parseFloat(process.env.NEXT_PUBLIC_STORE_LAT || '-27.3668'),
  longitude: parseFloat(process.env.NEXT_PUBLIC_STORE_LNG || '-70.3323'),
};

export const DEFAULT_COORDINATES = {
  latitude: STORE_INFO.latitude,
  longitude: STORE_INFO.longitude,
} as const;
