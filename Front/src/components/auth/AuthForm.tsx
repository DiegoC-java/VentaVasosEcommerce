'use client';

import { ReactNode } from 'react';

interface AuthFormProps {
  title: string;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  error: string;
  loading: boolean;
  submitText: string;
  children: ReactNode;
  redirectText: string;
  redirectLink: ReactNode;
}

export function AuthForm({
  title,
  onSubmit,
  error,
  loading,
  submitText,
  children,
  redirectText,
  redirectLink,
}: AuthFormProps) {
  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">{title}</h1>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={onSubmit} className="auth-form">
          {children}

          <button
            type="submit"
            disabled={loading}
            className="auth-button"
          >
            {loading ? 'Procesando...' : submitText}
          </button>
        </form>

        <p className="auth-redirect">
          {redirectText} {redirectLink}
        </p>
      </div>
    </div>
  );
}
