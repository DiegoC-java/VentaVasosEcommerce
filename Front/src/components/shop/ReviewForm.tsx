'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api-client';

interface ReviewFormProps {
  productId: number;
}

export default function ReviewForm({ productId }: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await apiClient.post(`/products/${productId}/reviews`, {
        rating,
        comment,
      });
      setComment('');
      window.location.reload();
    } catch (error: any) {
      alert(error.message || 'No se pudo enviar la reseña');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="review-item" style={{ marginTop: '16px' }}>
      <div className="review-header" style={{ marginBottom: '8px' }}>
        <strong>Tu reseña</strong>
      </div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
        <label htmlFor="rating">Rating:</label>
        <select
          id="rating"
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
        >
          <option value={5}>5 ⭐</option>
          <option value={4}>4 ⭐</option>
          <option value={3}>3 ⭐</option>
          <option value={2}>2 ⭐</option>
          <option value={1}>1 ⭐</option>
        </select>
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        placeholder="Comparte tu experiencia con este producto"
        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
      />

      <button
        type="submit"
        disabled={submitting}
        className="add-to-cart-btn"
        style={{ marginTop: '10px' }}
      >
        {submitting ? 'Enviando...' : 'Enviar reseña'}
      </button>
    </form>
  );
}
