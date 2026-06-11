'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

const MATERIALES: { value: string; label: string }[] = [
  { value: 'acero',    label: 'Acero' },
  { value: 'vidrio',   label: 'Vidrio' },
  { value: 'plástico', label: 'Plástico' },
  { value: 'cerámica', label: 'Cerámica' },
];

/**
 * FilterSidebar - Componente de sidebar para filtros avanzados
 * Permite filtrar por precio, material, stock y rating
 */
export function FilterSidebar() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [precioMin, setPrecioMin] = useState(
    searchParams.get('precioMin') ? parseFloat(searchParams.get('precioMin')!) : 0
  );
  const [precioMax, setPrecioMax] = useState(
    searchParams.get('precioMax') ? parseFloat(searchParams.get('precioMax')!) : 0
  );
  const [material, setMaterial] = useState(searchParams.get('categoria') || '');
  const [soloStock, setSoloStock] = useState(searchParams.get('soloStock') === 'true');
  const [minRating, setMinRating] = useState(
    searchParams.get('minRating') ? parseFloat(searchParams.get('minRating')!) : 0
  );

  const handlePrecioMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 0;
    setPrecioMin(value);
  };

  const handlePrecioMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 0;
    setPrecioMax(value);
  };

  const handleFilterClick = () => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (precioMin > 0) {
      params.set('precioMin', precioMin.toString());
    } else {
      params.delete('precioMin');
    }
    
    if (precioMax > 0) {
      params.set('precioMax', precioMax.toString());
    } else {
      params.delete('precioMax');
    }

    if (material) {
      params.set('categoria', material);
    } else {
      params.delete('categoria');
    }

    if (soloStock) {
      params.set('soloStock', 'true');
    } else {
      params.delete('soloStock');
    }

    if (minRating > 0) {
      params.set('minRating', minRating.toString());
    } else {
      params.delete('minRating');
    }
    
    params.set('pagina', '1');
    const newUrl = `/productos?${params.toString()}`;
    router.push(newUrl);
    router.refresh();
  };

  const handleClearFilters = () => {
    setPrecioMin(0);
    setPrecioMax(0);
    setMaterial('');
    setSoloStock(false);
    setMinRating(0);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('precioMin');
    params.delete('precioMax');
    params.delete('categoria');
    params.delete('soloStock');
    params.delete('minRating');
    params.set('pagina', '1');
    const newUrl = params.toString() ? `/productos?${params.toString()}` : '/productos';
    router.push(newUrl);
    router.refresh();
  };

  return (
    <div className="sidebar-container">
      <div className="sidebar">
        <h2 className="sidebar-title">Filtros</h2>

        {/* Filtro por Material/Categoría */}
        <div className="filter-section">
          <h3 className="filter-title">Categoría</h3>
          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            className="filter-select"
          >
            <option value="">Todos los materiales</option>
            {MATERIALES.map((mat) => (
              <option key={mat.value} value={mat.value}>
                {mat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro por Precio */}
        <div className="filter-section">
          <h3 className="filter-title">Rango de Precio</h3>
          
          <div className="price-range-container">
            <div className="price-input-group">
              <label htmlFor="precio-min" className="price-label">
                Desde
              </label>
              <input
                id="precio-min"
                type="number"
                value={precioMin === 0 ? '' : precioMin}
                onChange={handlePrecioMinChange}
                className="price-input"
                placeholder="0"
                min="0"
              />
              <span className="price-currency">CLP</span>
            </div>

            <div className="price-input-group">
              <label htmlFor="precio-max" className="price-label">
                Hasta
              </label>
              <input
                id="precio-max"
                type="number"
                value={precioMax === 0 ? '' : precioMax}
                onChange={handlePrecioMaxChange}
                className="price-input"
                placeholder="0"
                min="0"
              />
              <span className="price-currency">CLP</span>
            </div>

            <div className="range-display">
              <p>
                <span className="price-text">
                  ${precioMin.toLocaleString('es-CL')}
                </span>
                {' — '}
                <span className="price-text">
                  ${precioMax.toLocaleString('es-CL')}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Filtro por Disponibilidad */}
        <div className="filter-section">
          <h3 className="filter-title">Disponibilidad</h3>
          <label className="filter-checkbox-label">
            <input
              type="checkbox"
              checked={soloStock}
              onChange={(e) => setSoloStock(e.target.checked)}
              className="filter-checkbox"
            />
            <span>Solo productos en stock</span>
          </label>
        </div>

        {/* Filtro por Rating */}
        <div className="filter-section">
          <h3 className="filter-title">Calificación Mínima</h3>
          <div className="rating-filter">
            {[0, 1, 2, 3, 4].map((rating) => (
              <label key={rating} className="rating-option">
                <input
                  type="radio"
                  name="rating"
                  value={rating}
                  checked={minRating === rating}
                  onChange={(e) => setMinRating(parseFloat(e.target.value))}
                  className="rating-radio"
                />
                <span className="rating-label">
                  {rating === 0 ? 'Todas' : `${rating}+ estrellas`}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="filter-section">
          <button
            type="button"
            onClick={handleFilterClick}
            className="filter-btn"
          >
            Aplicar Filtros
          </button>

          <button
            type="button"
            onClick={handleClearFilters}
            className="clear-filters-btn"
          >
            Limpiar Filtros
          </button>
        </div>
      </div>
    </div>
  );
}
