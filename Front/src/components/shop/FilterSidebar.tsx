'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

interface FilterSidebarProps {
  initialPrecioMin?: number;
  initialPrecioMax?: number;
}

/**
 * FilterSidebar - Componente de sidebar para filtros
 * Permite filtrar productos por precio
 */
export function FilterSidebar({
  initialPrecioMin = 0,
  initialPrecioMax = 100000,
}: FilterSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [precioMin, setPrecioMin] = useState(
    searchParams.get('precioMin') ? parseFloat(searchParams.get('precioMin')!) : initialPrecioMin
  );
  const [precioMax, setPrecioMax] = useState(
    searchParams.get('precioMax') ? parseFloat(searchParams.get('precioMax')!) : initialPrecioMax
  );

  const handlePrecioMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 0;
    if (value <= precioMax) {
      setPrecioMin(value);
    }
  };

  const handlePrecioMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 100000;
    if (value >= precioMin) {
      setPrecioMax(value);
    }
  };

  const handleFilterClick = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('precioMin', precioMin.toString());
    params.set('precioMax', precioMax.toString());
    params.set('pagina', '1'); // Reset a primera página
    router.push(`/?${params.toString()}`);
  };

  const handleClearFilters = () => {
    setPrecioMin(initialPrecioMin);
    setPrecioMax(initialPrecioMax);
    router.push('/');
  };

  return (
    <div className="sidebar-container">
      <div className="sidebar">
        <h2 className="sidebar-title">🔍 Filtros</h2>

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
                value={precioMin}
                onChange={handlePrecioMinChange}
                className="price-input"
                placeholder="Mín"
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
                value={precioMax}
                onChange={handlePrecioMaxChange}
                className="price-input"
                placeholder="Máx"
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

          <button
            type="button"
            onClick={handleFilterClick}
            className="filter-btn"
          >
            Aplicar Filtro
          </button>

          <button
            type="button"
            onClick={handleClearFilters}
            className="clear-filters-btn"
          >
            Limpiar Filtros
          </button>
        </div>

        <div className="filter-section">
          <p className="text-sm text-gray-500 text-center">
            💡 Próximamente: Filtros por categoría y marca
          </p>
        </div>
      </div>
    </div>
  );
}
