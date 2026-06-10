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
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] px-4">
      <div className="max-w-md w-full bg-white rounded border border-[#E5E7EB] shadow-sm p-8 text-center">
        <div className="mb-6">
          <div className="inline-block px-4 py-2 bg-yellow-50 border border-yellow-200 rounded mb-4">
            <span className="text-yellow-700 font-bold text-sm uppercase tracking-wide">Pago Pendiente</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111827] mb-2">Tu pago está siendo procesado</h1>
        </div>

        <div className="mb-6 p-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded text-sm text-[#374151]">
          <p className="mb-2 font-medium">Métodos de pago pendientes:</p>
          <ul className="text-left list-disc list-inside space-y-1">
            <li>Efectivo (RapiPago, PagoFácil)</li>
            <li>Transferencia bancaria</li>
            <li>Boleto bancário</li>
          </ul>
        </div>

        <div className="mb-6 text-sm text-[#6B7280]">
          <p>Te notificaremos por email cuando se confirme el pago.</p>
          <p className="mt-2">Serás redirigido a tu cuenta en 10 segundos...</p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/mi-cuenta"
            className="bg-[#FACC15] text-[#000000] px-6 py-3 rounded font-semibold hover:bg-[#EAB308] transition text-center no-underline"
          >
            Ver mis pedidos
          </Link>
          <Link
            href="/productos"
            className="bg-white text-[#374151] border border-[#D1D5DB] px-6 py-3 rounded font-semibold hover:bg-[#F9FAFB] transition text-center no-underline"
          >
            Seguir comprando
          </Link>
        </div>
      </div>
    </div>
  );
}
