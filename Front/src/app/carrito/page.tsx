'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { addToCart, clearServerCart, createOrder, processPayment } from '@/services/orderService';
import { checkStockAvailability, StockCheckResult } from '@/services/productService';
import { guardarCarrito, limpiarCarrito, obtenerCarrito } from '@/lib/cartUtils';
import { sanitizeAddress, sanitizeText } from '@/lib/sanitize';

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

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notification, setNotification] = useState('');
  const [notificationType, setNotificationType] = useState<NotificationType>('info');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [stockErrors, setStockErrors] = useState<StockError[]>([]);
  const [isValidatingStock, setIsValidatingStock] = useState(false);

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

  const validateStock = async (): Promise<boolean> => {
    if (cartItems.length === 0) return true;

    setIsValidatingStock(true);
    setStockErrors([]);

    try {
      const items = cartItems.map(item => ({
        product_id: Number(item.id),
        quantity: item.cantidad,
      }));

      const result: StockCheckResult = await checkStockAvailability(items);

      if (!result.all_available) {
        const errors: StockError[] = result.unavailable.map(item => ({
          productId: String(item.product_id),
          productName: item.product_name || `Producto #${item.product_id}`,
          requested: item.requested,
          available: item.available,
        }));
        setStockErrors(errors);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error validando stock:', error);
      return true;
    } finally {
      setIsValidatingStock(false);
    }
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

  const parseStockErrorMessage = (message: string): { productId: number; available: number; requested: number } | null => {
    const match = message.match(/insufficient stock for product (\d+) \(available: (\d+), requested: (\d+)\)/i);
    if (match) {
      return {
        productId: parseInt(match[1]),
        available: parseInt(match[2]),
        requested: parseInt(match[3]),
      };
    }
    return null;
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
      showNotification('Debes iniciar sesión para pagar tu carrito', 'warning');
      setTimeout(() => {
        window.location.href = '/login';
      }, 800);
      return;
    }

    const sanitizedAddress = sanitizeAddress(deliveryAddress);
    const sanitizedNotes = sanitizeText(deliveryNotes);

    if (!sanitizedAddress) {
      showNotification('Ingresa una dirección de entrega válida', 'error');
      return;
    }

    if (sanitizedAddress.length < 10) {
      showNotification('La dirección debe tener al menos 10 caracteres', 'error');
      return;
    }

    setStockErrors([]);
    setIsProcessingCheckout(true);

    try {
      const stockValid = await validateStock();
      if (!stockValid) {
        showNotification('Algunos productos no tienen stock suficiente. Revisa los errores abajo.', 'error');
        setIsProcessingCheckout(false);
        return;
      }

      const formattedDeliveryAddress = sanitizedNotes
        ? `${sanitizedAddress} | Consideraciones: ${sanitizedNotes}`
        : sanitizedAddress;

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

      if (!payment.payment_url) {
        throw new Error('No se pudo obtener la URL de pago');
      }

      setCartItems([]);
      limpiarCarrito();
      showNotification('Orden creada. Redirigiendo al pago...', 'success');

      setTimeout(() => {
        window.location.href = payment.payment_url;
      }, 500);
    } catch (error: any) {
      console.error('Checkout error:', error);
      
      const stockError = parseStockErrorMessage(error.message || '');
      if (stockError) {
        const product = cartItems.find(item => Number(item.id) === stockError.productId);
        setStockErrors([{
          productId: String(stockError.productId),
          productName: product?.nombre || `Producto #${stockError.productId}`,
          requested: stockError.requested,
          available: stockError.available,
        }]);
        showNotification(
          `Stock insuficiente para "${product?.nombre || 'producto'}". Disponible: ${stockError.available}`,
          'error'
        );
      } else if (error.message?.includes('payment')) {
        showNotification('Error al procesar el pago. Por favor intenta nuevamente.', 'error');
      } else if (error.message?.includes('Sesión expirada')) {
        showNotification('Tu sesión ha expirado. Redirigiendo al login...', 'warning');
        setTimeout(() => {
          window.location.href = '/login';
        }, 1500);
      } else {
        showNotification(error.message || 'No se pudo completar el checkout. Intenta nuevamente.', 'error');
      }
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

      {notification && (
        <div className={`notification notification-${notificationType}`} style={{
          padding: '12px 20px',
          borderRadius: '8px',
          marginBottom: '16px',
          fontWeight: 500,
          backgroundColor: notificationType === 'error' ? '#fef2f2' : 
                          notificationType === 'warning' ? '#fffbeb' : 
                          notificationType === 'success' ? '#f0fdf4' : '#eff6ff',
          color: notificationType === 'error' ? '#dc2626' : 
                 notificationType === 'warning' ? '#d97706' : 
                 notificationType === 'success' ? '#16a34a' : '#2563eb',
          border: `1px solid ${
            notificationType === 'error' ? '#fecaca' : 
            notificationType === 'warning' ? '#fde68a' : 
            notificationType === 'success' ? '#bbf7d0' : '#bfdbfe'
          }`,
        }}>
          {notificationType === 'error' && '❌ '}
          {notificationType === 'warning' && '⚠️ '}
          {notificationType === 'success' && '✅ '}
          {notificationType === 'info' && 'ℹ️ '}
          {notification}
        </div>
      )}

      {stockErrors.length > 0 && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '16px',
        }}>
          <h3 style={{ color: '#dc2626', margin: '0 0 12px 0', fontSize: '1rem' }}>
            ⚠️ Problemas de stock detectados
          </h3>
          {stockErrors.map((error) => (
            <div key={error.productId} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 0',
              borderBottom: '1px solid #fecaca',
            }}>
              <div>
                <strong>{error.productName}</strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  Solicitado: {error.requested} | Disponible: {error.available}
                </p>
              </div>
              <button
                onClick={() => adjustQuantityToStock(error.productId, error.available)}
                style={{
                  backgroundColor: error.available > 0 ? '#2563eb' : '#dc2626',
                  color: 'white',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                }}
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

            <button 
              className="checkout-btn" 
              onClick={handleCheckout} 
              disabled={isProcessingCheckout || isValidatingStock || stockErrors.length > 0}
              style={{
                opacity: (isProcessingCheckout || isValidatingStock || stockErrors.length > 0) ? 0.7 : 1,
              }}
            >
              {isValidatingStock 
                ? '🔍 Verificando disponibilidad...' 
                : isProcessingCheckout 
                  ? '⏳ Procesando checkout...' 
                  : stockErrors.length > 0
                    ? '⚠️ Resuelve los errores de stock'
                    : '💳 Proceder al pago'}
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
