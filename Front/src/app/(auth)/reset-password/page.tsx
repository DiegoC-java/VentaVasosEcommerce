'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { AuthForm } from '@/components/auth/AuthForm';
import { FormInput } from '@/components/auth/FormInput';
import { API_BASE_URL } from '@/lib/api-config';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Token de recuperación inválido o faltante.');
    }
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          window.close();
          // Fallback si el browser bloquea el cierre (tab abierta sin window.open())
          setTimeout(() => router.push('/login'), 800);
        }, 2000);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data?.message || 'El enlace expiró o es inválido. Solicita uno nuevo.');
      }
    } catch {
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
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
          <h2 style={{ color: '#1a1a2e', fontSize: '22px', fontWeight: 'bold', marginBottom: '12px' }}>
            ¡Contraseña actualizada!
          </h2>
          <p style={{ color: '#6b7280', fontSize: '15px', lineHeight: '1.6' }}>
            Tu contraseña fue cambiada exitosamente. Esta ventana se cerrará en un momento.
          </p>
        </div>
      </div>
    );
  }

  return (
    <AuthForm
      title="Nueva Contraseña"
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      submitText="Cambiar contraseña"
      redirectText="¿Necesitas un nuevo enlace?"
      redirectLink={
        <Link href="/recuperar-password" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 'bold' }}>
          Solicitar aquí
        </Link>
      }
    >
      <FormInput
        id="password"
        label="Nueva contraseña"
        type="password"
        name="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Mínimo 8 caracteres"
      />
      <FormInput
        id="confirm"
        label="Confirmar contraseña"
        type="password"
        name="confirm"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Repite la contraseña"
      />
    </AuthForm>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#1a1a2e' }} />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
