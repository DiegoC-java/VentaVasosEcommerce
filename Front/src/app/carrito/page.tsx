'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { addToCart, clearServerCart, createOrder, processPayment } from '@/services/orderService';
import { guardarCarrito, limpiarCarrito, obtenerCarrito } from '@/lib/cartUtils';

interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
}

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notification, setNotification] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);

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

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  const getAuthToken = () => {
    const cookie = document.cookie
      .split(';')
      .find((value) => value.trim().startsWith('auth_token='));
    return cookie ? cookie.split('=')[1] : null;
  };

  const handleCheckout = async () => {
    const token = getAuthToken();
    if (!token) {
      showNotification('Debes iniciar sesión para pagar tu carrito');
      setTimeout(() => {
        window.location.href = '/login';
      }, 800);
      return;
    }

    if (!deliveryAddress.trim()) {
      showNotification('Ingresa una dirección de entrega');
      return;
    }

    const formattedDeliveryAddress = deliveryNotes.trim()
      ? `${deliveryAddress.trim()} | Consideraciones: ${deliveryNotes.trim()}`
      : deliveryAddress.trim();

    try {
      setIsProcessingCheckout(true);

      await clearServerCart();

      for (const item of cartItems) {
        const productId = Number(item.id);
        if (!Number.isFinite(productId) || productId <= 0) {
          continue;
        }

        await addToCart(productId, item.cantidad, item.precio);
      }

      const order = await createOrder({
        delivery_address: formattedDeliveryAddress,
        latitude: -33.4489,
        longitude: -70.6693,
      });

      const payment = await processPayment(order.id);

      setCartItems([]);
      limpiarCarrito();
      showNotification('Orden creada. Redirigiendo al pago...');

      setTimeout(() => {
        window.location.href = payment.payment_url;
      }, 500);
    } catch (error: any) {
      console.error('Checkout error:', error);
      showNotification(error.message || 'No se pudo completar el checkout');
    } finally {
      setIsProcessingCheckout(false);
    }
  };

  // Cálculos
  const subtotal = cartItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const envio = subtotal > 50000 ? 0 : 5000; // Envío gratis si tienes más de $50k
  const impuestos = Math.round(subtotal * 0.19); // 19% IVA
  const total = subtotal + envio + impuestos;

  if (isLoading) {
    return <div className="cart-container"><p>Cargando carrito...</p></div>;
  }

  return (
    <div className="cart-container">
      <h1 className="cart-title">🛒 Mi Carrito</h1>

      {notification && <div className="notification">{notification}</div>}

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
              <span>{cartItems.length} producto{cartItems.length !== 1 ? 's' : ''}</span>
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

            <div className="summary-section" style={{ marginTop: '16px' }}>
              <div className="summary-row" style={{ display: 'block' }}>
                <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Dirección de entrega</span>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div className="summary-row" style={{ display: 'block', marginTop: '8px' }}>
                <span style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Cosas a considerar (opcional)</span>
                <textarea
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', resize: 'vertical' }}
                />
              </div>
            </div>

            <button className="checkout-btn" onClick={handleCheckout} disabled={isProcessingCheckout}>
              {isProcessingCheckout ? '⏳ Procesando checkout...' : '💳 Proceder al pago'}
            </button>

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
