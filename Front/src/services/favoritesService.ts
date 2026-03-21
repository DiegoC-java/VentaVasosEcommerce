import { apiClient } from '@/lib/api-client';
import { Product } from './productService';

export async function addToFavorites(productId: number): Promise<void> {
  await apiClient.post(`/favorites/${productId}`, {});
}

export async function removeFromFavorites(productId: number): Promise<void> {
  await apiClient.delete(`/favorites/${productId}`);
}

export async function getUserFavorites(): Promise<Product[]> {
  return await apiClient.get('/favorites');
}

export async function checkIsFavorite(productId: number): Promise<boolean> {
  const response = await apiClient.get<{ is_favorite: boolean }>(`/favorites/${productId}/check`);
  return response.is_favorite;
}
