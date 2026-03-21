/**
 * Configuración centralizada de URLs y constantes de la aplicación
 */

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
export const API_INTERNAL_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';
