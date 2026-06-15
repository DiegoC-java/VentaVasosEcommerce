import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

    const forwardHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const xSignature = request.headers.get('x-signature');
    const xRequestId = request.headers.get('x-request-id');
    if (xSignature) forwardHeaders['x-signature'] = xSignature;
    if (xRequestId) forwardHeaders['x-request-id'] = xRequestId;

    const backendResponse = await fetch(`${API_URL}/webhooks/mercadopago`, {
      method: 'POST',
      headers: forwardHeaders,
      body: rawBody,
    });

    if (!backendResponse.ok) {
      console.error('Failed to forward webhook to backend:', backendResponse.statusText);
      return NextResponse.json({ error: 'Backend error' }, { status: 502 });
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ message: 'Webhook endpoint for MercadoPago' }, { status: 200 });
}
