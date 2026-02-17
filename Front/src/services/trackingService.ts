/**
 * Servicio para tracking GPS en tiempo real - conectado al Tracking Service via API Gateway
 */

import { apiClient } from '@/lib/api-client';

export interface Shipment {
  id: number;
  order_id: number;
  driver_id: number;
  status: 'PENDING' | 'DISPATCHED' | 'IN_TRANSIT' | 'DELIVERED' | 'FAILED';
  current_latitude?: number;
  current_longitude?: number;
  estimated_arrival?: string;
  actual_arrival?: string;
  created_at: string;
  updated_at: string;
}

export interface ShipmentUpdate {
  id: number;
  shipment_id: number;
  latitude: number;
  longitude: number;
  status: string;
  notes?: string;
  created_at: string;
}

export interface ETAResponse {
  shipment_id: number;
  eta: string;
  eta_unix: number;
  distance_km: number;
  calculated_at: string;
}

export interface LocationUpdate {
  type: 'location_update';
  latitude: number;
  longitude: number;
  status: string;
  timestamp: number;
}

/**
 * Obtiene detalles de un envío
 */
export async function getShipment(shipmentId: number): Promise<Shipment> {
  return apiClient.get<Shipment>(`/shipments/${shipmentId}`);
}

/**
 * Obtiene el ETA (tiempo estimado de llegada)
 */
export async function getShipmentETA(shipmentId: number): Promise<ETAResponse> {
  return apiClient.get<ETAResponse>(`/shipments/${shipmentId}/eta`);
}

/**
 * Obtiene historial de actualizaciones de ubicación
 */
export async function getShipmentUpdates(shipmentId: number): Promise<ShipmentUpdate[]> {
  return apiClient.get<ShipmentUpdate[]>(`/shipments/${shipmentId}/updates`);
}

/**
 * Actualiza la ubicación GPS (solo drivers)
 */
export async function updateLocation(
  shipmentId: number,
  latitude: number,
  longitude: number,
  status: string,
  notes?: string
): Promise<{ message: string; shipment_id: number; latitude: number; longitude: number; timestamp: number }> {
  return apiClient.post(`/shipments/${shipmentId}/location`, {
    latitude,
    longitude,
    status,
    notes,
  });
}

/**
 * Obtiene el envío activo de un driver (solo drivers)
 */
export async function getDriverCurrentShipment(driverId: number): Promise<Shipment> {
  return apiClient.get<Shipment>(`/driver/${driverId}/current`);
}

/**
 * Conecta al WebSocket para tracking en tiempo real
 */
export class TrackingWebSocket {
  private ws: WebSocket | null = null;
  private shipmentId: number;
  private onLocationUpdate: (update: LocationUpdate) => void;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor(shipmentId: number, onLocationUpdate: (update: LocationUpdate) => void) {
    this.shipmentId = shipmentId;
    this.onLocationUpdate = onLocationUpdate;
  }

  connect() {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8083';
    const url = `${wsUrl}/ws/track/${this.shipmentId}`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log(`WebSocket connected to shipment ${this.shipmentId}`);
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const data: LocationUpdate = JSON.parse(event.data);
        this.onLocationUpdate(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    this.ws.onclose = () => {
      console.log('WebSocket closed');
      
      // Auto-reconnect con backoff exponencial
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
        this.reconnectAttempts++;
        
        console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        
        setTimeout(() => {
          this.connect();
        }, delay);
      }
    };
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}
