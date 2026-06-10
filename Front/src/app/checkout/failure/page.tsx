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
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] px-4">
      <div className="max-w-md w-full bg-white rounded border border-[#E5E7EB] shadow-sm p-8 text-center">
        <div className="mb-6">
          <div className="inline-block px-4 py-2 bg-red-50 border border-red-200 rounded mb-4">
            <span className="text-red-700 font-bold text-sm uppercase tracking-wide">Pago Rechazado</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111827] mb-2">No se pudo procesar tu pago</h1>
        </div>

        <div className="mb-6 p-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded text-sm text-[#374151]">
          <p className="mb-2 font-medium">Posibles razones:</p>
          <ul className="text-left list-disc list-inside space-y-1">
            <li>Fondos insuficientes</li>
            <li>Datos de tarjeta incorrectos</li>
            <li>Tarjeta bloqueada</li>
            <li>Transacción cancelada</li>
          </ul>
        </div>

        <div className="mb-6 text-sm text-[#6B7280]">
          <p>No se realizó ningún cargo. Puedes intentar nuevamente.</p>
          <p className="mt-2">Serás redirigido al checkout en 10 segundos...</p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/checkout"
            className="bg-[#FACC15] text-[#000000] px-6 py-3 rounded font-semibold hover:bg-[#EAB308] transition text-center no-underline"
          >
            Intentar nuevamente
          </Link>
          <Link
            href="/carrito"
            className="bg-white text-[#374151] border border-[#D1D5DB] px-6 py-3 rounded font-semibold hover:bg-[#F9FAFB] transition text-center no-underline"
          >
            Volver al carrito
          </Link>
        </div>
      </div>
    </div>
  );
}
