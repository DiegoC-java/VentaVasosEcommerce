/**
 * Servicio de pagos con Mercado Pago
 * Integración para procesar pagos de órdenes
 */

import { apiClient } from '@/lib/api-client';

export interface MercadoPagoConfig {
  public_key: string;
  environment: string;
}

export interface PaymentPreferenceResponse {
  checkout_url: string;
  payment_id: string;
  public_key: string;
}

/**
 * Obtiene la clave pública de Mercado Pago
 */
export async function getMercadoPagoConfig(): Promise<MercadoPagoConfig> {
  return apiClient.get<MercadoPagoConfig>('/payments/public-key');
}

/**
 * Crea una preferencia de pago para una orden
 */
export async function createPayment(orderID: number): Promise<PaymentPreferenceResponse> {
  return apiClient.post<PaymentPreferenceResponse>('/payments/create', {
    order_id: orderID,
  });
}

/**
 * Redirige al checkout de Mercado Pago
 */
export function redirectToCheckout(checkoutURL: string) {
  window.location.href = checkoutURL;
}

/**
 * Inicializa el SDK de Mercado Pago en el cliente
 * @param publicKey - Clave pública de Mercado Pago
 */
export function initMercadoPagoSDK(publicKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('MercadoPago SDK only works on client side'));
      return;
    }

    if ((window as any).MercadoPago) {
      (window as any).MercadoPago = new (window as any).MercadoPago(publicKey);
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://sdk.mercadopago.com/js/v2';
    script.async = true;
    script.onload = () => {
      (window as any).MercadoPago = new (window as any).MercadoPago(publicKey);
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load MercadoPago SDK'));
    document.body.appendChild(script);
  });
}
