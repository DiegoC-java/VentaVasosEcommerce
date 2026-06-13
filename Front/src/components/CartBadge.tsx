'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { contarItemsEnCarrito } from '@/lib/cartUtils';

export function CartBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(contarItemsEnCarrito());

    const handleStorage = () => setCount(contarItemsEnCarrito());
    window.addEventListener('storage', handleStorage);
    window.addEventListener('cart-updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('cart-updated', handleStorage);
    };
  }, []);

  return (
    <Link href="/carrito" className="nav-link cart-nav-link">
      Carrito
      {count > 0 && (
        <span className="cart-badge">{count > 99 ? '99+' : count}</span>
      )}
    </Link>
  );
}
