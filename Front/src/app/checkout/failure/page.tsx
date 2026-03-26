'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CheckoutFailurePage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/checkout');
    }, 10000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Pago Rechazado
          </h1>
          <p className="text-gray-600">
            No se pudo procesar tu pago
          </p>
        </div>

        <div className="mb-6 p-4 bg-yellow-50 rounded-lg text-sm text-gray-700">
          <p className="mb-2">Posibles razones:</p>
          <ul className="text-left list-disc list-inside space-y-1">
            <li>Fondos insuficientes</li>
            <li>Datos de tarjeta incorrectos</li>
            <li>Tarjeta bloqueada</li>
            <li>Transacción cancelada</li>
          </ul>
        </div>

        <div className="mb-6 text-sm text-gray-600">
          <p>No se realizó ningún cargo. Puedes intentar nuevamente.</p>
          <p className="mt-2">Serás redirigido al checkout en 10 segundos...</p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/checkout"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            Intentar nuevamente
          </Link>
          <Link
            href="/carrito"
            className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
          >
            Volver al carrito
          </Link>
        </div>
      </div>
    </div>
  );
}
