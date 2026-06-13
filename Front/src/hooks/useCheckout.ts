'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CartItem, CheckoutStep, OrderTotals } from '@/types/checkout';
import { CHECKOUT_STEPS, SHIPPING_CONFIG, STORE_INFO } from '@/constants/checkout';
import { obtenerCarrito, limpiarCarrito } from '@/lib/cartUtils';
import { addToCart, clearServerCart, createOrder } from '@/services/orderService';
import { checkStockAvailability } from '@/services/productService';
import { getAuthToken } from '@/lib/auth-client';
import { createPayment } from '@/services/paymentService';
import type { CouponValidationResult } from '@/services/couponService';

interface UseCheckoutReturn {
  currentStep: CheckoutStep;
  currentStepIndex: number;
  cartItems: CartItem[];
  totals: OrderTotals;
  isLoading: boolean;
  isProcessing: boolean;
  isLoggedIn: boolean;
  error: string;
  appliedCoupon: CouponValidationResult | null;
  handleCouponApplied: (result: CouponValidationResult) => void;
  handleCouponRemoved: () => void;
  goToNextStep: () => Promise<void>;
  goToPreviousStep: () => void;
  clearError: () => void;
}

function calculateTotals(cartItems: CartItem[], discount: number = 0): OrderTotals {
  const subtotal = cartItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const subtotalAfterDiscount = Math.max(0, subtotal - discount);
  const tax = Math.round(subtotalAfterDiscount * SHIPPING_CONFIG.taxRate);
  const total = subtotalAfterDiscount + tax;

  return { subtotal, tax, discount, total };
}

export function useCheckout(): UseCheckoutReturn {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<CheckoutStep>('cart');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  
  useEffect(() => {
    setCartItems(obtenerCarrito());
    setIsLoading(false);
    setIsLoggedIn(Boolean(getAuthToken()));
    const stored = localStorage.getItem('chakana_saved_coupon');
    if (stored) {
      try { setAppliedCoupon(JSON.parse(stored)); } catch {}
    }
  }, []);

  const currentStepIndex = CHECKOUT_STEPS.findIndex(s => s.key === currentStep);
  const totals = calculateTotals(cartItems, appliedCoupon?.discount_amount || 0);

  const clearError = useCallback(() => setError(''), []);

  const handleCouponApplied = useCallback((result: CouponValidationResult) => {
    setAppliedCoupon(result);
  }, []);

  const handleCouponRemoved = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const validateStock = useCallback(async (): Promise<boolean> => {
    if (cartItems.length === 0) return false;

    try {
      const items = cartItems.map(item => ({
        product_id: Number(item.id),
        quantity: item.cantidad,
      }));

      const result = await checkStockAvailability(items);
      
      if (!result.all_available) {
        const unavailableNames = result.unavailable.map(
          u => u.product_name || `Producto #${u.product_id}`
        );
        setError(`Stock insuficiente para: ${unavailableNames.join(', ')}`);
        return false;
      }

      return true;
    } catch (err) {
      console.error('Error validating stock:', err);
      return true;
    }
  }, [cartItems]);

  const processOrder = useCallback(async (): Promise<void> => {
    setIsProcessing(true);
    setError('');

    try {
      const fullAddress = `Retiro en tienda - ${STORE_INFO.name}, ${STORE_INFO.address}`;

      await clearServerCart();

      for (const item of cartItems) {
        const productId = Number(item.id);
        if (Number.isFinite(productId) && productId > 0) {
          await addToCart(productId, item.cantidad, item.precio);
        }
      }

      const orderData: any = {
        delivery_address: fullAddress,
        latitude: STORE_INFO.latitude,
        longitude: STORE_INFO.longitude,
      };

      if (appliedCoupon) {
        orderData.coupon_code = appliedCoupon.coupon.code;
      }

      const order = await createOrder(orderData);

      const paymentPreference = await createPayment(order.id);

      if (!paymentPreference.checkout_url) {
        throw new Error('No se pudo obtener la URL de pago de Mercado Pago');
      }

      setCartItems([]);
      limpiarCarrito();
      setCurrentStep('confirmation');

      setTimeout(() => {
        window.location.href = paymentPreference.checkout_url;
      }, 2000);
    } catch (err: any) {
      console.error('Checkout error:', err);
      setError(err.message || 'Error al procesar el pedido');
    } finally {
      setIsProcessing(false);
    }
  }, [cartItems, appliedCoupon]);

  const goToNextStep = useCallback(async (): Promise<void> => {
    setError('');

    if (currentStep === 'cart') {
      if (!isLoggedIn) {
        router.push('/login?redirect=/checkout');
        return;
      }

      if (cartItems.length === 0) {
        setError('Tu carrito está vacío');
        return;
      }

      const stockOk = await validateStock();
      if (!stockOk) return;

      setCurrentStep('payment');
    } else if (currentStep === 'payment') {
      await processOrder();
    }
  }, [currentStep, isLoggedIn, cartItems, router, validateStock, processOrder]);

  const goToPreviousStep = useCallback((): void => {
    setError('');
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(CHECKOUT_STEPS[prevIndex].key);
    }
  }, [currentStepIndex]);

  return {
    currentStep,
    currentStepIndex,
    cartItems,
    totals,
    isLoading,
    isProcessing,
    isLoggedIn,
    error,
    appliedCoupon,
    handleCouponApplied,
    handleCouponRemoved,
    goToNextStep,
    goToPreviousStep,
    clearError,
  };
}
