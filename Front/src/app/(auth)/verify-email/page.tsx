'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { API_BASE_URL } from '@/lib/api-config';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Token de verificación inválido o faltante.');
      return;
    }

    fetch(`${API_BASE_URL}/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (res.ok) {
          setStatus('success');
          setMessage('Tu correo electrónico ha sido verificado exitosamente.');
        } else {
          const data = await res.json().catch(() => ({}));
          setStatus('error');
          setMessage(data?.message || 'El enlace expiró o es inválido. Solicita un nuevo registro.');
        }
      })
      .catch(() => {
        setStatus('error');
        setMessage('Error de conexión. Intenta de nuevo más tarde.');
      });
  }, [token]);

  const icon = status === 'loading' ? '⏳' : status === 'success' ? '✅' : '❌';
  const title =
    status === 'loading'
      ? 'Verificando tu correo...'
      : status === 'success'
      ? '¡Email verificado!'
      : 'Verificación fallida';

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      padding: '24px',
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '48px 40px',
        maxWidth: '440px',
        width: '100%',
        textAlign: 'center',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ fontSize: '56px', marginBottom: '16px' }}>{icon}</div>
        <h2 style={{ color: '#1a1a2e', fontSize: '22px', fontWeight: 'bold', marginBottom: '12px' }}>
          {title}
        </h2>
        <p style={{ color: '#6b7280', fontSize: '15px', lineHeight: '1.6', marginBottom: '28px' }}>
          {message || 'Procesando...'}
        </p>
        {status !== 'loading' && (
          <Link href="/login" style={{
            display: 'inline-block',
            background: '#e2b04a',
            color: '#1a1a2e',
            padding: '12px 28px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: 'bold',
            fontSize: '15px',
          }}>
            Ir a iniciar sesión
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1a1a2e',
      }}>
        <div style={{ color: '#e2b04a', fontSize: '18px' }}>Cargando...</div>
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
