/**
 * Configuration management with environment validation
 * Validates required environment variables and provides type-safe access
 */

type EnvVar = {
  key: string;
  required: boolean;
  default?: string;
  validate?: (value: string) => boolean;
};

const envVars: EnvVar[] = [
  { key: 'NEXT_PUBLIC_API_URL', required: true, default: 'http://localhost:8080/api/v1' },
  { key: 'NEXT_PUBLIC_WS_URL', required: false, default: 'ws://localhost:8083' },
  { key: 'NODE_ENV', required: false, default: 'development' },
];

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function validateConfig(): void {
  const errors: string[] = [];

  for (const envVar of envVars) {
    const value = process.env[envVar.key] || envVar.default;
    
    if (envVar.required && !value) {
      errors.push(`Missing required environment variable: ${envVar.key}`);
      continue;
    }

    if (value && envVar.validate && !envVar.validate(value)) {
      errors.push(`Invalid value for environment variable: ${envVar.key}`);
    }
  }

  if (errors.length > 0 && process.env.NODE_ENV === 'production') {
    console.error('Configuration errors:', errors);
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

export const config = {
  api: {
    baseUrl: getEnvVar('NEXT_PUBLIC_API_URL', 'http://localhost:8080/api/v1'),
    wsUrl: getEnvVar('NEXT_PUBLIC_WS_URL', 'ws://localhost:8083'),
    timeout: 30000,
  },
  env: {
    isDevelopment: process.env.NODE_ENV === 'development',
    isProduction: process.env.NODE_ENV === 'production',
    isTest: process.env.NODE_ENV === 'test',
  },
  security: {
    tokenCookieName: 'auth_token',
    csrfEnabled: process.env.NODE_ENV === 'production',
  },
  features: {
    enableAnalytics: process.env.NODE_ENV === 'production',
    enableSentry: !!process.env.SENTRY_DSN,
  },
} as const;

export function isSecretConfigured(secretName: string): boolean {
  const value = process.env[secretName];
  if (!value) return false;
  
  const placeholders = ['tu-', 'your-', 'change-', 'xxx', 'placeholder'];
  return !placeholders.some(p => value.toLowerCase().includes(p));
}

export function getSecureHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };
}

if (typeof window === 'undefined') {
  validateConfig();
}

export default config;
