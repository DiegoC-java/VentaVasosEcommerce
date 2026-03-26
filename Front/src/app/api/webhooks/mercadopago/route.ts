/**
 * Webhook de Mercado Pago
 * Recibe notificaciones de cambios en el estado de pago
 */

import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log('MercadoPago webhook received:', JSON.stringify(body, null, 2));

    const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';
    
    const response = await fetch(`${API_URL}/webhooks/mercadopago`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      console.error('Failed to forward webhook to backend:', response.statusText);
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}

export async function GET() {
  return NextResponse.json({ message: 'Webhook endpoint for MercadoPago' }, { status: 200 });
}
