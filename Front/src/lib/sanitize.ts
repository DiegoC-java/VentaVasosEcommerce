/**
 * Input sanitization utilities to prevent XSS and injection attacks
 */

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
};

const DANGEROUS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /data:/gi,
  /vbscript:/gi,
  /expression\s*\(/gi,
];

/**
 * Escapes HTML entities to prevent XSS
 */
export function escapeHtml(str: string): string {
  if (typeof str !== 'string') return '';
  return str.replace(/[&<>"'`=/]/g, (char) => HTML_ENTITIES[char] || char);
}

/**
 * Removes dangerous patterns from input
 */
export function removeDangerousPatterns(str: string): string {
  if (typeof str !== 'string') return '';
  let result = str;
  for (const pattern of DANGEROUS_PATTERNS) {
    result = result.replace(pattern, '');
  }
  return result;
}

/**
 * Sanitizes text input - removes dangerous patterns and trims
 */
export function sanitizeText(input: string): string {
  if (typeof input !== 'string') return '';
  return removeDangerousPatterns(input.trim());
}

/**
 * Sanitizes text for safe HTML display
 */
export function sanitizeForDisplay(input: string): string {
  if (typeof input !== 'string') return '';
  return escapeHtml(sanitizeText(input));
}

/**
 * Sanitizes email input
 */
export function sanitizeEmail(email: string): string {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase().replace(/[<>'"]/g, '');
}

/**
 * Sanitizes phone number - only allows digits, +, -, spaces, parentheses
 */
export function sanitizePhone(phone: string): string {
  if (typeof phone !== 'string') return '';
  return phone.replace(/[^0-9+\-\s()]/g, '').trim();
}

/**
 * Sanitizes address input
 */
export function sanitizeAddress(address: string): string {
  if (typeof address !== 'string') return '';
  return sanitizeText(address)
    .replace(/[<>]/g, '')
    .slice(0, 500);
}

/**
 * Sanitizes numeric input - returns NaN if invalid
 */
export function sanitizeNumber(input: string | number): number {
  if (typeof input === 'number') return input;
  if (typeof input !== 'string') return NaN;
  const cleaned = input.replace(/[^0-9.-]/g, '');
  return parseFloat(cleaned);
}

/**
 * Sanitizes integer input
 */
export function sanitizeInteger(input: string | number): number {
  const num = sanitizeNumber(input);
  return Number.isFinite(num) ? Math.floor(num) : NaN;
}

/**
 * Sanitizes SQL-like patterns (for display/logging, not for queries)
 * Note: Always use parameterized queries on backend
 */
export function sanitizeSqlPatterns(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/['";\\]/g, '')
    .replace(/--/g, '')
    .replace(/\/\*/g, '')
    .replace(/\*\//g, '')
    .replace(/\b(DROP|DELETE|INSERT|UPDATE|SELECT|UNION|OR|AND)\s+/gi, '');
}

/**
 * Validates and sanitizes URL
 */
export function sanitizeUrl(url: string): string | null {
  if (typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Comprehensive sanitization for form inputs
 */
export function sanitizeFormData<T extends Record<string, unknown>>(
  data: T,
  rules: Partial<Record<keyof T, 'text' | 'email' | 'phone' | 'address' | 'number' | 'integer' | 'url'>>
): T {
  const result = { ...data };
  
  for (const [key, rule] of Object.entries(rules)) {
    const value = data[key as keyof T];
    if (value === undefined || value === null) continue;
    
    switch (rule) {
      case 'text':
        (result as Record<string, unknown>)[key] = sanitizeText(String(value));
        break;
      case 'email':
        (result as Record<string, unknown>)[key] = sanitizeEmail(String(value));
        break;
      case 'phone':
        (result as Record<string, unknown>)[key] = sanitizePhone(String(value));
        break;
      case 'address':
        (result as Record<string, unknown>)[key] = sanitizeAddress(String(value));
        break;
      case 'number':
        (result as Record<string, unknown>)[key] = sanitizeNumber(value as string | number);
        break;
      case 'integer':
        (result as Record<string, unknown>)[key] = sanitizeInteger(value as string | number);
        break;
      case 'url':
        (result as Record<string, unknown>)[key] = sanitizeUrl(String(value));
        break;
    }
  }
  
  return result;
}

/**
 * Sanitiza HTML arbitrario usando DOMPurify (solo cliente).
 * Usar ÚNICAMENTE cuando sea estrictamente necesario renderizar HTML del usuario
 * (ej: descripciones de productos con formato).
 * Nunca pasar a dangerouslySetInnerHTML sin llamar esta función primero.
 */
export function sanitizeHtml(dirty: string): string {
  if (typeof window === 'undefined') {
    // SSR: escapar todo, no se puede usar DOMPurify
    return escapeHtml(dirty);
  }
  // Importación dinámica para evitar errores de SSR
  const DOMPurify = require('dompurify');
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li', 'span'],
    ALLOWED_ATTR: [],
    FORBID_CONTENTS: ['script', 'style', 'iframe', 'object', 'embed'],
  }) as string;
}

export default {
  escapeHtml,
  sanitizeText,
  sanitizeForDisplay,
  sanitizeEmail,
  sanitizePhone,
  sanitizeAddress,
  sanitizeNumber,
  sanitizeInteger,
  sanitizeUrl,
  sanitizeFormData,
  sanitizeHtml,
};
