/**
 * Servicio para gestión de reviews/valoraciones de productos
 */

import { apiClient } from '@/lib/api-client';

export interface ProductReview {
  id: number;
  product_id: number;
  user_id: number;
  rating: number;
  comment: string;
  reviewer_name: string;
  created_at: string;
}

export interface ReviewStats {
  average_rating: number;
  total_reviews: number;
  rating_distribution: {
    [key: number]: number;
  };
}

/**
 * Obtiene las reviews de un producto
 */
export async function getProductReviews(productId: number, limit: number = 20): Promise<ProductReview[]> {
  return apiClient.get<ProductReview[]>(`/products/${productId}/reviews?limit=${limit}`);
}

/**
 * Crea o actualiza una review (usuario debe estar autenticado)
 */
export async function submitReview(productId: number, rating: number, comment: string): Promise<{ message: string }> {
  return apiClient.post<{ message: string }>(`/products/${productId}/reviews`, {
    rating,
    comment,
  });
}

/**
 * Calcula estadísticas de reviews localmente
 */
export function calculateReviewStats(reviews: ProductReview[]): ReviewStats {
  if (reviews.length === 0) {
    return {
      average_rating: 0,
      total_reviews: 0,
      rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };
  }

  const distribution: { [key: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalRating = 0;

  reviews.forEach((review) => {
    distribution[review.rating]++;
    totalRating += review.rating;
  });

  return {
    average_rating: totalRating / reviews.length,
    total_reviews: reviews.length,
    rating_distribution: distribution,
  };
}
