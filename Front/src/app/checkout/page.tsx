'use client';

import { useCheckout } from '@/hooks/useCheckout';
import {
  CheckoutProgress,
  CartStep,
  PaymentStep,
  ConfirmationStep,
  CheckoutNavigation,
} from '@/components/checkout';

export default function CheckoutPage() {
  const {
    currentStep,
    currentStepIndex,
    cartItems,
    totals,
    isLoading,
    isProcessing,
    error,
    handleCouponApplied,
    handleCouponRemoved,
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
          {error}
        </div>
      )}

      <div className="checkout-content">
        <StepContent
          currentStep={currentStep}
          cartItems={cartItems}
          totals={totals}
          onCouponApplied={handleCouponApplied}
          onCouponRemoved={handleCouponRemoved}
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
  totals: any;
  onCouponApplied: (result: any) => void;
  onCouponRemoved: () => void;
}

function StepContent({
  currentStep,
  cartItems,
  totals,
  onCouponApplied,
  onCouponRemoved,
}: StepContentProps) {
  switch (currentStep) {
    case 'cart':
      return (
        <CartStep
          cartItems={cartItems}
          totals={totals}
          onCouponApplied={onCouponApplied}
          onCouponRemoved={onCouponRemoved}
        />
      );

    case 'payment':
      return (
        <PaymentStep
          cartItems={cartItems}
          totals={totals}
        />
      );

    case 'confirmation':
      return <ConfirmationStep />;

    default:
      return null;
  }
}
