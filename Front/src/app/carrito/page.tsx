'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatCLP } from '@/lib/formatters';
import { guardarCarrito, obtenerCarrito } from '@/lib/cartUtils';

interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
}

interface StockError {
  productId: string;
  productName: string;
  requested: number;
  available: number;
}

type NotificationType = 'success' | 'error' | 'warning' | 'info';

const notificationClassByType: Record<NotificationType, string> = {
  success: 'notification-success',
  error: 'notification-error',
  warning: 'notification-warning',
  info: 'notification-info',
};

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notification, setNotification] = useState('');
  const [notificationType, setNotificationType] = useState<NotificationType>('info');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [stockErrors, setStockErrors] = useState<StockError[]>([]);

  useEffect(() => {
    setCartItems(obtenerCarrito());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    setIsLoggedIn(Boolean(getAuthToken()));
  }, []);

  useEffect(() => {
    if (!isLoading) {
      guardarCarrito(cartItems);
      window.dispatchEvent(new Event('cart-updated'));
    }
  }, [cartItems, isLoading]);

  const updateQuantity = (id: string, cantidad: number) => {
    if (cantidad < 1) return;
    setCartItems(prev => prev.map(item => item.id === id ? { ...item, cantidad } : item));
  };

  const removeItem = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
    showNotification('Producto eliminado del carrito');
  };

  const clearCart = () => {
    if (window.confirm('¿Estás seguro de que quieres vaciar el carrito?')) {
      setCartItems([]);
      showNotification('Carrito vaciado');
    }
  };

  const showNotification = (msg: string, type: NotificationType = 'info') => {
    setNotification(msg);
    setNotificationType(type);
    setTimeout(() => setNotification(''), type === 'error' ? 5000 : 3000);
  };

  const adjustQuantityToStock = (productId: string, availableStock: number) => {
    if (availableStock <= 0) {
      removeItem(productId);
      showNotification('Producto sin stock eliminado del carrito', 'warning');
    } else {
      setCartItems(prev =>
        prev.map(item => item.id === productId ? { ...item, cantidad: availableStock } : item)
      );
      setStockErrors(prev => prev.filter(e => e.productId !== productId));
      showNotification(`Cantidad ajustada al stock disponible (${availableStock})`, 'info');
    }
  };

  const getAuthToken = () => {
    const cookie = document.cookie
      .split(';')
      .find((value) => value.trim().startsWith('auth_token='));
    return cookie ? cookie.split('=')[1] : null;
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const totalUnits = cartItems.reduce((sum, item) => sum + item.cantidad, 0);
  const impuestos = Math.round(subtotal * 0.19);
  const total = subtotal + impuestos;

  if (isLoading) {
    return <div className="cart-container"><p>Cargando carrito...</p></div>;
  }

  return (
    <div className="cart-container">
      <div className="cart-hero">
        <h1 className="cart-title">Mi Carrito</h1>
        <p className="cart-subtitle">
          Revisa tus productos, ajusta cantidades y continúa al checkout cuando estés listo.
        </p>
      </div>

      {notification && (
        <div className={`notification ${notificationClassByType[notificationType]}`}>
          {notification}
        </div>
      )}

      {stockErrors.length > 0 && (
        <div className="stock-errors-box">
          <h3 className="stock-errors-title">Problemas de stock detectados</h3>
          {stockErrors.map((error) => (
            <div key={error.productId} className="stock-error-item">
              <div>
                <strong>{error.productName}</strong>
                <p className="stock-error-meta">
                  Solicitado: {error.requested} | Disponible: {error.available}
                </p>
              </div>
              <button
                onClick={() => adjustQuantityToStock(error.productId, error.available)}
                className={error.available > 0 ? 'stock-error-action adjust' : 'stock-error-action remove'}
              >
                {error.available > 0 ? `Ajustar a ${error.available}` : 'Eliminar'}
              </button>
            </div>
          ))}
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <p className="empty-cart-text">Tu carrito está vacío</p>
          <p className="empty-cart-subtitle">
            Agrega productos desde el catálogo para comenzar
          </p>
          <Link href="/productos" className="continue-shopping-btn">
            Ir al catálogo
          </Link>
        </div>
      ) : (
        <div className="cart-wrapper">
          <div className="cart-items-section">
            <div className="cart-header">
              <span>
                <strong>{totalUnits}</strong> unidad{totalUnits !== 1 ? 'es' : ''} · {cartItems.length} producto{cartItems.length !== 1 ? 's' : ''}
              </span>
              <button onClick={clearCart} className="clear-cart-btn">
                Vaciar carrito
              </button>
            </div>

            <div className="cart-items">
              {cartItems.map((item) => (
                <div key={item.id} className="cart-item">
                  {item.imagenUrl ? (
                    <img src={item.imagenUrl} alt={item.nombre} className="cart-item-image" />
                  ) : (
                    <div className="cart-item-image-placeholder">IMG</div>
                  )}

                  <div className="cart-item-details">
                    <h3>
                      <Link href={`/productos/${item.id}`} className="cart-item-name-link">
                        {item.nombre}
                      </Link>
                    </h3>
                    <p className="item-price">{formatCLP(item.precio)}</p>
                    <p className="item-qty-label">
                      Cantidad: <strong>{item.cantidad}</strong>
                    </p>
                  </div>

                  <div className="quantity-control">
                    <button
                      onClick={() => updateQuantity(item.id, item.cantidad - 1)}
                      className="qty-btn"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.cantidad}
                      onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                      className="qty-input"
                      placeholder="Cantidad"
                      title="Cantidad del producto"
                    />
                    <button
                      onClick={() => updateQuantity(item.id, item.cantidad + 1)}
                      className="qty-btn"
                    >
                      +
                    </button>
                  </div>

                  <div className="cart-item-total">
                    <div className="item-total-formula">
                      {formatCLP(item.precio)} × {item.cantidad}
                    </div>
                    {formatCLP(item.precio * item.cantidad)}
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="remove-btn"
                    title="Eliminar del carrito"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="cart-summary">
            <h2>Resumen de compra</h2>

            <div className="summary-section">
              <div className="summary-row">
                <span>Subtotal:</span>
                <span>{formatCLP(subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>IVA (19%):</span>
                <span>{formatCLP(impuestos)}</span>
              </div>
              <div className="summary-row">
                <span>Envío:</span>
                <span className="free-shipping">Retiro gratis</span>
              </div>
            </div>

            <div className="summary-row total">
              <span>Total:</span>
              <span>{formatCLP(total)}</span>
            </div>

            <Link
              href="/checkout"
              className={`checkout-btn ${stockErrors.length > 0 ? 'checkout-btn-disabled' : ''}`}
            >
              {stockErrors.length > 0
                ? 'Resuelve los errores de stock'
                : 'Proceder al checkout'}
            </Link>

            {!isLoggedIn && (
              <p style={{ marginTop: '10px', fontSize: '0.9rem', color: '#b91c1c' }}>
                Para finalizar la compra debes iniciar sesión.
              </p>
            )}

            <Link href="/productos" className="continue-shopping-inline">
              Seguir comprando
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
