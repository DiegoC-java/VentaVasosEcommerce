'use client';

'use client';

import { useState } from 'react';
import { login } from '@/actions/auth';
import Link from 'next/link';
import { AuthForm } from '@/components/auth/AuthForm';
import { FormInput } from '@/components/auth/FormInput';
import { useAuth } from '@/hooks/useAuth';

/**
 * LoginManager - Enrutador de Login
 * Encapsula toda la lógica y UI del login
 */
export default function LoginPage() {
  const { error, loading, setError, setLoading, handleAuthResponse } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const resultado = await login({ email, password });
    await handleAuthResponse(resultado);

    setLoading(false);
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
    </AuthForm>
  );
}
