/**
 * Utilidades para normalizar respuestas del API
 * Centraliza la conversión de diferentes formatos del backend a tipos del frontend
 */

import { Order, OrderItem, Shipment } from '@/types/models';

/**
 * Normaliza una orden del API a formato del frontend
 */
export function normalizeOrder(order: any): Order {
  return {
    id: order.id,
    user_id: order.user_id,
    order_number: order.order_number,
    total_clp: order.total_clp ?? order.total_amount ?? 0,
    total_amount: order.total_amount ?? order.total_clp ?? 0,
    status: order.status as Order['status'],
    payment_status: order.payment_status as Order['payment_status'],
    delivery_address: order.delivery_address || '',
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

/**
 * Normaliza un item de orden del API a formato del frontend
 */
export function normalizeOrderItem(item: any): OrderItem {
  return {
    id: item.id,
    order_id: item.order_id,
    product_id: item.product_id,
    product_name: item.product_name,
    quantity: item.quantity,
    price_clp_per_unit: item.price_clp_per_unit ?? item.unit_price ?? 0,
    unit_price: item.unit_price ?? item.price_clp_per_unit ?? 0,
  };
}

/**
 * Normaliza un envío del API a formato del frontend
 */
export function normalizeShipment(shipment: any): Shipment {
  return {
    id: shipment.id,
    order_id: shipment.order_id,
    driver_id: shipment.driver_id || 0,
    driver_name: shipment.driver_name,
    status: shipment.status,
    tracking_id: shipment.tracking_id,
    current_latitude: shipment.current_latitude ?? shipment.current_lat,
    current_longitude: shipment.current_longitude ?? shipment.current_lng,
    current_lat: shipment.current_lat ?? shipment.current_latitude,
    current_lng: shipment.current_lng ?? shipment.current_longitude,
    estimated_arrival: shipment.estimated_arrival ?? shipment.estimated_eta,
    estimated_eta: shipment.estimated_eta ?? shipment.estimated_arrival,
    actual_arrival: shipment.actual_arrival ?? shipment.actual_delivery,
    actual_delivery: shipment.actual_delivery ?? shipment.actual_arrival,
    created_at: shipment.created_at,
    updated_at: shipment.updated_at,
  };
}
