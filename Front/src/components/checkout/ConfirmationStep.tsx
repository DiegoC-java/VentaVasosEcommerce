'use client';

export function ConfirmationStep() {
  return (
    <div className="checkout-confirmation">
      <div className="checkout-confirmation-icon">🎉</div>
      <h2>¡Orden creada exitosamente!</h2>
      <p>Serás redirigido a Webpay para completar el pago...</p>
      <div className="checkout-spinner" />
    </div>
  );
}
