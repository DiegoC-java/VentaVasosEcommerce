/**
 * Cliente HTTP para comunicarse con el API Gateway
 * Maneja autenticación JWT y manejo de errores centralizado
 */

import { getApiAuthToken, clearAuthToken } from './auth-client';
import { API_BASE_URL } from './api-config';

interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

interface ApiSuccess<T> {
  success: true;
  data: T;
}

type ApiResponse<T> = ApiSuccess<T> | ApiError;

export class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Realiza una petición HTTP al API Gateway
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await getApiAuthToken();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const mergedHeaders = {
      ...headers,
      ...(options.headers as Record<string, string>),
    };

    const url = `${this.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: mergedHeaders,
        credentials: 'include',
      });

      if (response.status === 401) {
        const authErrorReason = response.headers.get('X-Auth-Error') || 'unknown';
        clearAuthToken();
        if (typeof window !== 'undefined') {
          const isAdminPath = window.location.pathname.startsWith('/admin');
          const redirectParam = isAdminPath ? '?redirect=/admin' : '';
          window.location.href = `/login${redirectParam}`;
        }
        const error = new Error(`Sesión inválida (${authErrorReason})`);
        (error as any).response = {
          status: response.status,
          authErrorReason,
        };
        throw error;
      }

      const data: ApiResponse<T> = await response.json();

      // API Gateway responde con { success: true/false }
      if (!response.ok || !data.success) {
        const errorMessage = !data.success ? data.error?.message : 'Error en la petición';
        const error = new Error(errorMessage || 'Error desconocido');
        // Agregar información adicional del error para debugging
        (error as any).response = { data, status: response.status };
        throw error;
      }

      // Retornar solo los datos (unwrap)
      return data.data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // RESTful methods
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// Instancia singleton
export const apiClient = new ApiClient();
