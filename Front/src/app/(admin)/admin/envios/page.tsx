'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function EnviosAdminPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin');
  }, [router]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '50vh',
        color: '#64748b',
        fontSize: '16px',
      }}
    >
      El modulo de envios no esta disponible por ahora.
    </div>
  );
}
