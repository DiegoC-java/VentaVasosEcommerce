/**
 * Image upload utilities with MinIO storage
 * Supports HD quality images with automatic optimization
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export interface UploadResult {
  url: string;
  filename: string;
  size: number;
  mimetype: string;
}

export interface UploadOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  folder?: string;
}

const DEFAULT_OPTIONS: UploadOptions = {
  maxWidth: 1920,
  maxHeight: 1080,
  quality: 0.9,
  folder: 'products',
};

export async function compressImage(
  file: File,
  options: UploadOptions = {}
): Promise<Blob> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > opts.maxWidth! || height > opts.maxHeight!) {
          const ratio = Math.min(opts.maxWidth! / width, opts.maxHeight! / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo crear el contexto del canvas'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Error al comprimir la imagen'));
            }
          },
          file.type === 'image/png' ? 'image/png' : 'image/jpeg',
          opts.quality
        );
      };
      img.onerror = () => reject(new Error('Error al cargar la imagen'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImage(
  file: File,
  options: UploadOptions = {}
): Promise<UploadResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen');
  }

  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    throw new Error('La imagen no debe superar 10MB');
  }

  const compressedBlob = await compressImage(file, opts);
  const compressedFile = new File([compressedBlob], file.name, { type: compressedBlob.type });

  const formData = new FormData();
  formData.append('file', compressedFile);
  formData.append('folder', opts.folder || 'products');

  const token = getAuthToken();
  const headers: HeadersInit = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/uploads/image`, {
    method: 'POST',
    headers,
    body: formData,
    credentials: 'include',
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error?.message || 'Error al subir la imagen');
  }

  return data.data;
}

export async function uploadMultipleImages(
  files: File[],
  options: UploadOptions = {},
  onProgress?: (completed: number, total: number) => void
): Promise<UploadResult[]> {
  const results: UploadResult[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const result = await uploadImage(files[i], options);
    results.push(result);
    onProgress?.(i + 1, files.length);
  }

  return results;
}

export async function deleteImage(imageUrl: string): Promise<void> {
  const token = getAuthToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/uploads/image`, {
    method: 'DELETE',
    headers,
    body: JSON.stringify({ url: imageUrl }),
    credentials: 'include',
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error?.message || 'Error al eliminar la imagen');
  }
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  const cookie = document.cookie
    .split(';')
    .find((c) => c.trim().startsWith('auth_token='));
  return cookie ? cookie.split('=')[1] : null;
}

export function isValidImageType(file: File): boolean {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  return validTypes.includes(file.type);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
