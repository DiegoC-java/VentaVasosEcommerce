'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface SearchResult {
  id: number;
  name: string;
  base_price_clp: number;
  images?: string[];
  stock: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const searchProducts = async () => {
      if (query.length < 2) {
        setResults([]);
        setIsOpen(false);
        return;
      }

      setIsLoading(true);
      try {
        const response = await fetch(`${API_URL}/products?search=${encodeURIComponent(query)}&limit=5`);
        const data = await response.json();
        
        if (data.success && data.data) {
          const filtered = data.data.filter((p: SearchResult) => 
            p.name.toLowerCase().includes(query.toLowerCase())
          );
          setResults(filtered.slice(0, 5));
          setIsOpen(filtered.length > 0);
        }
      } catch (error) {
        console.error('Error searching products:', error);
      } finally {
        setIsLoading(false);
      }
    };

    const debounce = setTimeout(searchProducts, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  const handleSelect = (productId: number) => {
    setQuery('');
    setIsOpen(false);
    router.push(`/productos/${productId}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsOpen(false);
      router.push(`/productos?busqueda=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div ref={searchRef} className="search-container">
      <form onSubmit={handleSubmit} className="search-form">
        <div className="search-input-wrapper">
          <svg 
            className="search-icon" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (results.length > 0) setIsOpen(true);
            }}
            placeholder="Buscar vasos..."
            className="search-input"
            aria-label="Buscar productos"
          />
          {isLoading && (
            <div className="search-spinner" />
          )}
        </div>
      </form>

      {isOpen && results.length > 0 && (
        <div className="search-results">
          {results.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => handleSelect(product.id)}
              className="search-result-item"
            >
              {product.images?.[0] ? (
                <img 
                  src={product.images[0]} 
                  alt={product.name}
                  className="search-result-image"
                />
              ) : (
                <div className="search-result-placeholder">📦</div>
              )}
              <div className="search-result-info">
                <span className="search-result-name">{product.name}</span>
                <span className="search-result-price">
                  ${product.base_price_clp.toLocaleString('es-CL')}
                </span>
              </div>
              {product.stock > 0 ? (
                <span className="search-result-stock in-stock">En stock</span>
              ) : (
                <span className="search-result-stock out-stock">Sin stock</span>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSubmit}
            className="search-view-all"
          >
            Ver todos los resultados para "{query}"
          </button>
        </div>
      )}
    </div>
  );
}
