'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

interface SortFormProps {
  currentSort?: string;
}

/**
 * SortForm - Formulario de ordenamiento de productos
 * Permite ordenar productos manteniendo los filtros actuales
 */
export function SortForm({ currentSort }: SortFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ordenar, setOrdenar] = useState(currentSort || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    
    if (ordenar) {
      params.set('ordenar', ordenar);
    } else {
      params.delete('ordenar');
    }
    
    params.set('pagina', '1'); // Reset a primera página
    const newUrl = `/productos?${params.toString()}`;
    router.push(newUrl);
    router.refresh();
  };

  return (
    <form className="sort-form" onSubmit={handleSubmit}>
      <label htmlFor="ordenar" className="sort-label">
        Ordenar por:
      </label>
      <select
        id="ordenar"
        name="ordenar"
        value={ordenar}
        onChange={(e) => setOrdenar(e.target.value)}
        className="sort-select"
      >
        <option value="">Más recientes</option>
        <option value="precio-desc">Precio mayor</option>
        <option value="precio-asc">Precio menor</option>
        <option value="nombre">Nombre (A-Z)</option>
        <option value="rating">Mejor calificados</option>
        <option value="popular">Más populares</option>
      </select>
      <button type="submit" className="sort-btn">
        Aplicar
      </button>
    </form>
  );
}
