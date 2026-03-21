'use client';

import { useCheckout } from '@/hooks/useCheckout';
import {
  CheckoutProgress,
  CartStep,
  ShippingStep,
  PaymentStep,
  ConfirmationStep,
  CheckoutNavigation,
} from '@/components/checkout';

export default function CheckoutPage() {
  const {
    currentStep,
    currentStepIndex,
    cartItems,
    shippingInfo,
    totals,
    isLoading,
    isProcessing,
    error,
    setShippingInfo,
    goToNextStep,
    goToPreviousStep,
  } = useCheckout();

  if (isLoading) {
    return (
      <div className="checkout-container">
        <div className="checkout-loading">Cargando...</div>
      </div>
    );
  }

  const canProceed = currentStep !== 'cart' || cartItems.length > 0;

  return (
    <div className="checkout-container">
      <h1 className="checkout-title">Checkout</h1>

      <CheckoutProgress 
        currentStep={currentStep} 
        currentStepIndex={currentStepIndex} 
      />

      {error && (
        <div className="checkout-error">
          ❌ {error}
        </div>
      )}

      <div className="checkout-content">
        <StepContent
          currentStep={currentStep}
          cartItems={cartItems}
          shippingInfo={shippingInfo}
          totals={totals}
          onShippingChange={setShippingInfo}
        />
      </div>

      <CheckoutNavigation
        currentStep={currentStep}
        currentStepIndex={currentStepIndex}
        isProcessing={isProcessing}
        canProceed={canProceed}
        onNext={goToNextStep}
        onPrevious={goToPreviousStep}
      />
    </div>
  );
}

interface StepContentProps {
  currentStep: string;
  cartItems: any[];
  shippingInfo: any;
  totals: any;
  onShippingChange: (info: any) => void;
}

function StepContent({
  currentStep,
  cartItems,
  shippingInfo,
  totals,
  onShippingChange,
}: StepContentProps) {
  switch (currentStep) {
    case 'cart':
      return <CartStep cartItems={cartItems} totals={totals} />;
    
    case 'shipping':
      return (
        <ShippingStep
          shippingInfo={shippingInfo}
          onChange={onShippingChange}
          totals={totals}
          itemCount={cartItems.length}
        />
      );
    
    case 'payment':
      return (
        <PaymentStep
          cartItems={cartItems}
          shippingInfo={shippingInfo}
          totals={totals}
        />
      );
    
    case 'confirmation':
      return <ConfirmationStep />;
    
    default:
      return null;
  }
}
