'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CheckoutSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState('');

  useEffect(() => {
    const externalReference = searchParams.get('external_reference');
    
    if (externalReference) {
      setOrderNumber(externalReference);
    }

    const timer = setTimeout(() => {
      router.push('/mi-cuenta');
    }, 10000);

    return () => clearTimeout(timer);
  }, [searchParams, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Pago Exitoso
          </h1>
          <p className="text-gray-600">
            Tu pago ha sido procesado correctamente
          </p>
        </div>

        {orderNumber && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Número de orden:</p>
            <p className="text-lg font-bold text-blue-600">{orderNumber}</p>
          </div>
        )}

        <div className="mb-6 text-sm text-gray-600">
          <p>Recibirás un email con los detalles de tu compra.</p>
          <p className="mt-2">Serás redirigido a tu cuenta en 10 segundos...</p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/mi-cuenta"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            Ver mis pedidos
          </Link>
          <Link
            href="/productos"
            className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
          >
            Seguir comprando
          </Link>
        </div>
      </div>
    </div>
  );
}
