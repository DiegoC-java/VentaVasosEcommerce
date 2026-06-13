'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthForm } from '@/components/auth/AuthForm';
import { FormInput } from '@/components/auth/FormInput';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton';
import { useAuth } from '@/hooks/useAuth';
import { login } from '@/actions/auth';

/**
 * LoginPage - Página de Login
 * Usa Server Action para garantizar que la cookie se guarde correctamente
 */
export default function LoginPage() {
  const { error, loading, setError, setLoading, handleAuthResponse } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Llamar al server action que maneja todo correctamente
      const resultado = await login({ email, password });
      await handleAuthResponse(resultado);
    } catch (error) {
      await handleAuthResponse({
        exito: false,
        error: error instanceof Error ? error.message : 'Error en el login',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthForm
      title="Iniciar Sesión"
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      submitText="Iniciar sesión"
      redirectText="¿No tienes cuenta?"
      redirectLink={<Link href="/register" style={{color: '#667eea', textDecoration: 'none', fontWeight: 'bold'}}>Regístrate aquí</Link>}
    >
      <GoogleLoginButton callbackUrl="/productos" />
      
      <div className="auth-divider">
        <span>O continúa con email</span>
      </div>

      <FormInput
        id="email"
        label="Email"
        type="email"
        name="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="tu@email.com"
      />
      <FormInput
        id="password"
        label="Contraseña"
        type="password"
        name="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Mínimo 8 caracteres"
      />
      <div style={{ textAlign: 'right', marginTop: '-8px' }}>
        <Link
          href="/recuperar-password"
          style={{ color: '#667eea', fontSize: '13px', textDecoration: 'none' }}
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </div>
    </AuthForm>
  );
}
