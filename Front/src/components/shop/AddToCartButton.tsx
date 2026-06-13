'use client';

import { useState } from 'react';
import { agregarAlCarrito } from '@/lib/cartUtils';

interface AddToCartProps {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  stock: number;
  className?: string;
}

export function AddToCartButton({ id, nombre, precio, imagenUrl, stock, className }: AddToCartProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  const handleAddToCart = () => {
    if (stock === 0) return;

    setIsAdding(true);
    
    agregarAlCarrito({
      id,
      nombre,
      precio,
      imagenUrl,
    });

    window.dispatchEvent(new Event('cart-updated'));
    setShowNotification(true);
    setIsAdding(false);
    
    setTimeout(() => setShowNotification(false), 2000);
  };

  return (
    <>
      <button
        onClick={handleAddToCart}
        disabled={stock === 0 || isAdding}
        className={className ?? 'add-to-cart-btn'}
        title={stock === 0 ? 'Producto agotado' : 'Agregar al carrito'}
      >
        {isAdding ? 'Agregando...' : 'Agregar'}
      </button>
      {showNotification && (
        <div className="mini-notification">
          Agregado al carrito
        </div>
      )}
    </>
  );
}
