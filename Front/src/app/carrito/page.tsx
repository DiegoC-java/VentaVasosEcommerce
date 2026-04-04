'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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

  // Cargar carrito desde localStorage al montar
  useEffect(() => {
    setCartItems(obtenerCarrito());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    setIsLoggedIn(Boolean(getAuthToken()));
  }, []);

  // Guardar carrito en localStorage cuando cambie
  useEffect(() => {
    if (!isLoading) {
      guardarCarrito(cartItems);
    }
  }, [cartItems, isLoading]);

  const updateQuantity = (id: string, cantidad: number) => {
    if (cantidad < 1) return;
    setCartItems(prev =>
      prev.map(item =>
        item.id === id ? { ...item, cantidad } : item
      )
    );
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
        prev.map(item =>
          item.id === productId ? { ...item, cantidad: availableStock } : item
        )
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

  // Cálculos
  const subtotal = cartItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const totalUnits = cartItems.reduce((sum, item) => sum + item.cantidad, 0);
  const envio = subtotal > 50000 ? 0 : 5000; // Envío gratis si tienes más de $50k
  const impuestos = Math.round(subtotal * 0.19); // 19% IVA
  const total = subtotal + envio + impuestos;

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
          {notificationType === 'error' && '❌ '}
          {notificationType === 'warning' && '⚠️ '}
          {notificationType === 'success' && '✅ '}
          {notificationType === 'info' && 'ℹ️ '}
          {notification}
        </div>
      )}

      {stockErrors.length > 0 && (
        <div className="stock-errors-box">
          <h3 className="stock-errors-title">
            ⚠️ Problemas de stock detectados
          </h3>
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
          <div className="empty-cart-icon">🛒</div>
          <p className="empty-cart-text">Tu carrito está vacío</p>
          <p className="empty-cart-subtitle">
            Agrega productos desde el catálogo para comenzar
          </p>
          <Link href="/productos" className="continue-shopping-btn">
            🛍️ Ir al catálogo
          </Link>
        </div>
      ) : (
        <div className="cart-wrapper">
          <div className="cart-items-section">
            <div className="cart-header">
              <span>
                {cartItems.length} producto{cartItems.length !== 1 ? 's' : ''} diferentes • {totalUnits} unidad{totalUnits !== 1 ? 'es' : ''}
              </span>
              <button onClick={clearCart} className="clear-cart-btn">
                ✕ Vaciar carrito
              </button>
            </div>

            <div className="cart-items">
              {cartItems.map((item) => (
                <div key={item.id} className="cart-item">
                  {item.imagenUrl ? (
                    <img src={item.imagenUrl} alt={item.nombre} className="cart-item-image" />
                  ) : (
                    <div className="cart-item-image-placeholder">📦</div>
                  )}

                  <div className="cart-item-details">
                    <h3>{item.nombre}</h3>
                    <p className="item-price">${item.precio.toLocaleString('es-CL')}</p>
                    <p className="item-qty-label">
                      Cantidad seleccionada: <strong>{item.cantidad}</strong> unidad{item.cantidad !== 1 ? 'es' : ''}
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
                      ${item.precio.toLocaleString('es-CL')} × {item.cantidad}
                    </div>
                    ${(item.precio * item.cantidad).toLocaleString('es-CL')}
                  </div>

                  <button 
                    onClick={() => removeItem(item.id)}
                    className="remove-btn"
                    title="Eliminar del carrito"
                  >
                    🗑️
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
                <span>${subtotal.toLocaleString('es-CL')}</span>
              </div>
              <div className="summary-row">
                <span>IVA (19%):</span>
                <span>${impuestos.toLocaleString('es-CL')}</span>
              </div>
              <div className="summary-row">
                <span>Envío:</span>
                <span className={envio === 0 ? 'free-shipping' : ''}>
                  {envio === 0 ? '¡GRATIS!' : `$${envio.toLocaleString('es-CL')}`}
                </span>
              </div>
            </div>

            {envio > 0 && (
              <div className="shipping-hint">
                ℹ️ Envío gratis para compras mayores a $50.000
              </div>
            )}

            <div className="summary-row total">
              <span>Total:</span>
              <span>${total.toLocaleString('es-CL')}</span>
            </div>

            <Link 
              href="/checkout"
              className={`checkout-btn ${stockErrors.length > 0 ? 'checkout-btn-disabled' : ''}`}
            >
              {stockErrors.length > 0
                ? '⚠️ Resuelve los errores de stock'
                : '💳 Proceder al checkout'}
            </Link>

            {!isLoggedIn && (
              <p style={{ marginTop: '10px', fontSize: '0.9rem', color: '#b91c1c' }}>
                Para finalizar la compra debes iniciar sesión.
              </p>
            )}

            <Link href="/productos" className="continue-shopping-inline">
              ← Seguir comprando
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
