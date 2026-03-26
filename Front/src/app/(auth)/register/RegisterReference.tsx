'use client';

import { useState } from 'react';
import { register } from '@/actions/auth';
import Link from 'next/link';
import { AuthForm } from '@/components/auth/AuthForm';
import { FormInput } from '@/components/auth/FormInput';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton';
import { useAuth } from '@/hooks/useAuth';

/**
 * RegisterReference - Enrutador de Registro
 * Encapsula toda la lógica y UI del registro
 */
export function RegisterReference() {
  const { error, loading, setError, setLoading, handleAuthResponse } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    nombre: '',
    password: '',
    passwordConfirm: '',
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const resultado = await register(formData);
    await handleAuthResponse(resultado);

    setLoading(false);
  }

  return (
    <AuthForm
      title="Crear Cuenta"
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      submitText="Crear Cuenta"
      redirectText="¿Ya tienes cuenta?"
      redirectLink={<Link href="/login" style={{color: '#667eea', textDecoration: 'none', fontWeight: 'bold'}}>Inicia sesión aquí</Link>}
    >
      <GoogleLoginButton callbackUrl="/productos" />
      
      <div className="auth-divider">
        <span>O regístrate con email</span>
      </div>

      <FormInput
        id="email"
        label="Email"
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="tu@email.com"
      />
      <FormInput
        id="nombre"
        label="Nombre"
        type="text"
        name="nombre"
        value={formData.nombre}
        onChange={handleChange}
        placeholder="Tu nombre completo"
      />
      <FormInput
        id="password"
        label="Contraseña"
        type="password"
        name="password"
        value={formData.password}
        onChange={handleChange}
        placeholder="Mínimo 8 caracteres"
      />
      <FormInput
        id="passwordConfirm"
        label="Confirmar Contraseña"
        type="password"
        name="passwordConfirm"
        value={formData.passwordConfirm}
        onChange={handleChange}
        placeholder="Repite tu contraseña"
      />
    </AuthForm>
  );
}
