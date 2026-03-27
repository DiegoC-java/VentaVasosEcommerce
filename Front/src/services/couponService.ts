/**
 * Servicio para gestión de cupones de descuento
 */

import { apiClient } from '@/lib/api-client';

export interface Coupon {
  id: number;
  code: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: number;
  min_purchase_amount: number;
  max_discount_amount?: number;
  usage_limit?: number;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_until?: string;
  created_at: string;
  updated_at: string;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon: Coupon;
  discount_amount: number;
  final_amount: number;
}

function normalizeCouponsPayload(payload: unknown): Coupon[] {
  if (Array.isArray(payload)) {
    return payload as Coupon[];
  }

  // Compatibilidad defensiva con respuestas inconsistentes del backend/proxy.
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;

    if (Array.isArray(record.coupons)) {
      return record.coupons as Coupon[];
    }

    if (Array.isArray(record.items)) {
      return record.items as Coupon[];
    }
  }

  return [];
}

/**
 * Valida un cupón y calcula el descuento
 */
export async function validateCoupon(code: string, subtotal: number): Promise<CouponValidationResult> {
  return apiClient.post<CouponValidationResult>('/coupons/validate', {
    code: code.toUpperCase(),
    subtotal,
  });
}

/**
 * Obtiene todos los cupones activos (para mostrar al usuario)
 */
export async function getActiveCoupons(): Promise<Coupon[]> {
  const payload = await apiClient.get<unknown>('/coupons');
  return normalizeCouponsPayload(payload);
}

/**
 * Formatea el descuento para mostrar al usuario
 */
export function formatDiscount(coupon: Coupon): string {
  if (coupon.discount_type === 'PERCENTAGE') {
    return `${coupon.discount_value}% de descuento`;
  } else {
    return `$${coupon.discount_value.toLocaleString('es-CL')} de descuento`;
  }
}

/**
 * Formatea las condiciones del cupón
 */
export function formatCouponConditions(coupon: Coupon): string {
  const conditions: string[] = [];

  if (coupon.min_purchase_amount > 0) {
    conditions.push(`Compra mínima: $${coupon.min_purchase_amount.toLocaleString('es-CL')}`);
  }

  if (coupon.max_discount_amount) {
    conditions.push(`Descuento máximo: $${coupon.max_discount_amount.toLocaleString('es-CL')}`);
  }

  if (coupon.valid_until) {
    const date = new Date(coupon.valid_until);
    conditions.push(`Válido hasta: ${date.toLocaleDateString('es-CL')}`);
  }

  return conditions.join(' • ');
}
