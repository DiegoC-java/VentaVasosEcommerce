/**
 * Cliente HTTP para comunicarse con el API Gateway
 * Maneja autenticación JWT y manejo de errores centralizado
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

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
   * Obtiene el token JWT de las cookies
   */
  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    
    const cookies = document.cookie.split(';');
    const authCookie = cookies.find(c => c.trim().startsWith('auth_token='));
    
    if (!authCookie) return null;
    
    return authCookie.split('=')[1];
  }

  /**
   * Realiza una petición HTTP al API Gateway
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getAuthToken();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Agregar token si existe
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Merge con headers personalizados
    const mergedHeaders = {
      ...headers,
      ...(options.headers as Record<string, string>),
    };

    const url = `${this.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: mergedHeaders,
        credentials: 'include', // Envía cookies en cross-origin (localhost:3000 → localhost:8080)
      });

      // Si es 401, el token expiró
      if (response.status === 401) {
        // Limpiar cookie y redirigir a login
        if (typeof window !== 'undefined') {
          document.cookie = 'auth_token=; Max-Age=0; path=/;';
          window.location.href = '/login';
        }
        throw new Error('Sesión expirada');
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
