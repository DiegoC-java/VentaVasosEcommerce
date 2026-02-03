'use client';

'use client';

import { useState } from 'react';

/**
 * CartReference - Carrito de compras
 * Gestiona los productos agregados al carrito
 */
export default function CartPage() {
  // TODO: Conectar con localStorage o context para gestionar carrito
  const [cartItems] = useState([]);

  return (
    <div className="cart-container">
      <h1 className="cart-title">Mi Carrito</h1>

      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <p>Tu carrito está vacío</p>
          <p className="empty-cart-subtitle">
            Agrega productos desde el catálogo para comenzar
          </p>
          <a href="/" className="continue-shopping-btn">
            Ir al catálogo
          </a>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cartItems.map((item: any) => (
              <div key={item.id} className="cart-item">
                <img src={item.imagen} alt={item.nombre} className="cart-item-image" />
                <div className="cart-item-details">
                  <h3>{item.nombre}</h3>
                  <p>Precio: ${item.precio}</p>
                  <p>Cantidad: {item.cantidad}</p>
                </div>
                <div className="cart-item-total">
                  ${(item.precio * item.cantidad).toLocaleString('es-CL')}
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h2>Resumen de compra</h2>
            <div className="summary-row">
              <span>Subtotal:</span>
              <span>$0</span>
            </div>
            <div className="summary-row">
              <span>Envío:</span>
              <span>$0</span>
            </div>
            <div className="summary-row total">
              <span>Total:</span>
              <span>$0</span>
            </div>
            <button className="checkout-btn">Proceder al pago</button>
          </div>
        </>
      )}
    </div>
  );
}
