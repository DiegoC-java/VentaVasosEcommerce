'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';

interface GoogleLoginButtonProps {
  callbackUrl?: string;
  className?: string;
}

export function GoogleLoginButton({ callbackUrl = '/productos', className = '' }: GoogleLoginButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      await signIn('google', { callbackUrl, redirect: true });
    } catch (error) {
      console.error('Error signing in with Google:', error);
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleGoogleLogin}
      disabled={loading}
      className={`google-login-btn ${loading ? 'loading' : ''} ${className}`}
      type="button"
    >
      <span>{loading ? 'Conectando...' : 'Continuar con Google'}</span>
    </button>
  );
}
