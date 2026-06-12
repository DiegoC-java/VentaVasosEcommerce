'use client';

import { useState } from 'react';

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
}

export function ProductImageGallery({ images, productName }: ProductImageGalleryProps) {
  const [selected, setSelected] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="gallery-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <path d="M21 15l-5-5L5 21"/>
        </svg>
        <span>Sin imagen</span>
      </div>
    );
  }

  return (
    <div className="gallery-wrapper">
      <div className="gallery-main">
        <img
          src={images[selected]}
          alt={`${productName} - foto ${selected + 1}`}
          className="gallery-main-image"
        />
        {images.length > 1 && (
          <>
            <button
              className="gallery-arrow gallery-arrow-left"
              onClick={() => setSelected((prev) => (prev - 1 + images.length) % images.length)}
              aria-label="Imagen anterior"
            >
              ‹
            </button>
            <button
              className="gallery-arrow gallery-arrow-right"
              onClick={() => setSelected((prev) => (prev + 1) % images.length)}
              aria-label="Imagen siguiente"
            >
              ›
            </button>
            <div className="gallery-counter">{selected + 1} / {images.length}</div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="gallery-thumbnails">
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`gallery-thumb${i === selected ? ' active' : ''}`}
              aria-label={`Ver foto ${i + 1}`}
            >
              <img src={src} alt={`${productName} miniatura ${i + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
