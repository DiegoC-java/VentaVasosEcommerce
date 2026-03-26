'use client';

import { useState, useEffect } from 'react';
import { StarRating } from '@/components/StarRating';
import { getProductReviews, submitReview, calculateReviewStats, ProductReview } from '@/services/reviewService';

interface ReviewSectionProps {
  productId: number;
}

/**
 * ReviewSection - Sección completa de reviews para página de producto
 * Incluye estadísticas, lista de reviews y formulario para agregar/editar
 */
export function ReviewSection({ productId }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    loadReviews();
  }, [productId]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const data = await getProductReviews(productId, 50);
      setReviews(data);
    } catch (err) {
      console.error('Error loading reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await submitReview(productId, newRating, newComment);
      setSuccess('¡Reseña guardada exitosamente!');
      setNewComment('');
      setNewRating(5);
      setShowForm(false);
      setTimeout(() => {
        loadReviews();
        setSuccess('');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Error al guardar la reseña. Debes iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const stats = calculateReviewStats(reviews);

  return (
    <div className="review-section">
      <h2 className="text-2xl font-bold mb-6">Opiniones de Clientes</h2>

      {/* Estadísticas de Reviews */}
      <div className="review-stats-card">
        <div className="review-stats-summary">
          <div className="text-center">
            <div className="text-5xl font-bold text-gray-800">
              {stats.average_rating.toFixed(1)}
            </div>
            <StarRating rating={stats.average_rating} size="lg" />
            <div className="text-sm text-gray-600 mt-2">
              {stats.total_reviews} {stats.total_reviews === 1 ? 'reseña' : 'reseñas'}
            </div>
          </div>

          {/* Distribución de ratings */}
          <div className="rating-distribution">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.rating_distribution[star] || 0;
              const percentage = stats.total_reviews > 0 ? (count / stats.total_reviews) * 100 : 0;

              return (
                <div key={star} className="rating-bar-container">
                  <span className="rating-bar-label">{star}★</span>
                  <div className="rating-bar-wrapper">
                    <div
                      className="rating-bar-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="rating-bar-count">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Botón para escribir reseña */}
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-write-review"
        >
          {showForm ? 'Cancelar' : 'Escribir una reseña'}
        </button>

        {/* Formulario de nueva reseña */}
        {showForm && (
          <form onSubmit={handleSubmitReview} className="review-form">
            <h3 className="text-lg font-semibold mb-3">Tu Opinión</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">
                Calificación
              </label>
              <StarRating
                rating={newRating}
                size="lg"
                interactive
                onRatingChange={setNewRating}
              />
            </div>

            <div className="mb-4">
              <label htmlFor="comment" className="block text-sm font-medium mb-2">
                Comentario (opcional)
              </label>
              <textarea
                id="comment"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={4}
                placeholder="Comparte tu experiencia con este producto..."
                className="review-textarea"
                maxLength={500}
              />
              <div className="text-xs text-gray-500 mt-1">
                {newComment.length}/500 caracteres
              </div>
            </div>

            {error && (
              <div className="alert-error mb-4">
                {error}
              </div>
            )}

            {success && (
              <div className="alert-success mb-4">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-submit-review"
            >
              {submitting ? 'Guardando...' : 'Publicar Reseña'}
            </button>
          </form>
        )}
      </div>

      {/* Lista de Reviews */}
      <div className="reviews-list">
        {loading ? (
          <div className="text-center py-8 text-gray-500">
            Cargando reseñas...
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Aún no hay reseñas para este producto. ¡Sé el primero en opinar!
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="review-header">
                <div>
                  <div className="review-author">{review.reviewer_name}</div>
                  <StarRating rating={review.rating} size="sm" />
                </div>
                <div className="review-date">
                  {new Date(review.created_at).toLocaleDateString('es-CL', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </div>
              </div>
              {review.comment && (
                <p className="review-comment">{review.comment}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
