'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthForm } from '@/components/auth/AuthForm';
import { FormInput } from '@/components/auth/FormInput';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton';
import { useAuth } from '@/hooks/useAuth';
import { LoginSchema } from '@/lib/validations';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

/**
 * LoginManager - Enrutador de Login
 * Llama directamente al API Gateway desde el navegador (client-side)
 * para que el navegador guarde automáticamente la cookie del Set-Cookie header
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
      // Validar datos
      const validado = LoginSchema.parse({ email, password });

      // Llamar directamente al API Gateway (client-side)
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // CRÍTICO: permite que el navegador guarde la cookie
        body: JSON.stringify({
          email: validado.email,
          password: validado.password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        await handleAuthResponse({
          exito: false,
          error: data.error?.message || 'Email o contraseña inválidos',
        });
        return;
      }

      // Login exitoso - el navegador ya guardó la cookie con Set-Cookie header
      await handleAuthResponse({
        exito: true,
        usuario: data.data.user,
      });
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
    </AuthForm>
  );
}
