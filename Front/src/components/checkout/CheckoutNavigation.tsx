'use client';

import Link from 'next/link';
import { CheckoutStep } from '@/types/checkout';

interface CheckoutNavigationProps {
  currentStep: CheckoutStep;
  currentStepIndex: number;
  isProcessing: boolean;
  canProceed: boolean;
  onNext: () => void;
  onPrevious: () => void;
}

export function CheckoutNavigation({
  currentStep,
  currentStepIndex,
  isProcessing,
  canProceed,
  onNext,
  onPrevious,
}: CheckoutNavigationProps) {
  if (currentStep === 'confirmation') {
    return null;
  }

  return (
    <div className="checkout-nav">
      <BackButton
        currentStepIndex={currentStepIndex}
        isProcessing={isProcessing}
        onPrevious={onPrevious}
      />
      
      <NextButton
        currentStep={currentStep}
        isProcessing={isProcessing}
        canProceed={canProceed}
        onNext={onNext}
      />
    </div>
  );
}

function BackButton({
  currentStepIndex,
  isProcessing,
  onPrevious,
}: {
  currentStepIndex: number;
  isProcessing: boolean;
  onPrevious: () => void;
}) {
  if (currentStepIndex > 0) {
    return (
      <button
        type="button"
        onClick={onPrevious}
        className="checkout-btn checkout-btn-secondary"
        disabled={isProcessing}
      >
        ← Anterior
      </button>
    );
  }

  return (
    <Link href="/carrito" className="checkout-btn checkout-btn-secondary">
      ← Volver al carrito
    </Link>
  );
}

function NextButton({
  currentStep,
  isProcessing,
  canProceed,
  onNext,
}: {
  currentStep: CheckoutStep;
  isProcessing: boolean;
  canProceed: boolean;
  onNext: () => void;
}) {
  const getButtonText = () => {
    if (isProcessing) return 'Procesando...';
    if (currentStep === 'payment') return '💳 Pagar ahora';
    return 'Continuar →';
  };

  return (
    <button
      type="button"
      onClick={onNext}
      className="checkout-btn checkout-btn-primary"
      disabled={isProcessing || !canProceed}
    >
      {getButtonText()}
    </button>
  );
}
