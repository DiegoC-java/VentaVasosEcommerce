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
    if (externalReference) setOrderNumber(externalReference);

    const timer = setTimeout(() => {
      router.push('/mi-cuenta');
    }, 10000);
    return () => clearTimeout(timer);
  }, [searchParams, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] px-4">
      <div className="max-w-md w-full bg-white rounded border border-[#E5E7EB] shadow-sm p-8 text-center">
        <div className="mb-6">
          <div className="inline-block px-4 py-2 bg-green-50 border border-green-200 rounded mb-4">
            <span className="text-green-700 font-bold text-sm uppercase tracking-wide">Pago Exitoso</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111827] mb-2">Tu pago ha sido procesado</h1>
          <p className="text-[#6B7280]">Tu pago ha sido procesado correctamente</p>
        </div>

        {orderNumber && (
          <div className="mb-6 p-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded">
            <p className="text-sm text-[#6B7280] mb-1">Número de orden:</p>
            <p className="text-lg font-bold text-[#111827]">{orderNumber}</p>
          </div>
        )}

        <div className="mb-6 text-sm text-[#6B7280]">
          <p>Recibirás un email con los detalles de tu compra.</p>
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
