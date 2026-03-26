'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CheckoutPendingPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/mi-cuenta');
    }, 10000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Pago Pendiente
          </h1>
          <p className="text-gray-600">
            Tu pago está siendo procesado
          </p>
        </div>

        <div className="mb-6 p-4 bg-blue-50 rounded-lg text-sm text-gray-700">
          <p className="mb-2">Métodos de pago pendientes:</p>
          <ul className="text-left list-disc list-inside space-y-1">
            <li>Efectivo (RapiPago, PagoFácil)</li>
            <li>Transferencia bancaria</li>
            <li>Boleto bancário</li>
          </ul>
        </div>

        <div className="mb-6 text-sm text-gray-600">
          <p>Te notificaremos por email cuando se confirme el pago.</p>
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
