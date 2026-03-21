'use client';

import { CheckoutStep } from '@/types/checkout';
import { CHECKOUT_STEPS } from '@/constants/checkout';

interface CheckoutProgressProps {
  currentStep: CheckoutStep;
  currentStepIndex: number;
}

export function CheckoutProgress({ currentStep, currentStepIndex }: CheckoutProgressProps) {
  return (
    <div className="checkout-steps">
      {CHECKOUT_STEPS.map((step, index) => (
        <div
          key={step.key}
          className={`checkout-step ${currentStep === step.key ? 'active' : ''} ${index < currentStepIndex ? 'completed' : ''}`}
        >
          <div className="checkout-step-icon">
            {index < currentStepIndex ? '✓' : step.icon}
          </div>
          <span className="checkout-step-label">{step.label}</span>
          {index < CHECKOUT_STEPS.length - 1 && <div className="checkout-step-line" />}
        </div>
      ))}
    </div>
  );
}
