'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface LocationUpdate {
  shipment_id: number;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}

interface TrackingData {
  connected: boolean;
  location: LocationUpdate | null;
  error: string | null;
}

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8083';

export function useTracking(shipmentId: number | null) {
  const [data, setData] = useState<TrackingData>({
    connected: false,
    location: null,
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (!shipmentId) return;

    try {
      const ws = new WebSocket(`${WS_URL}/ws/track/${shipmentId}`);

      ws.onopen = () => {
        console.log('WebSocket connected');
        setData(prev => ({ ...prev, connected: true, error: null }));
      };

      ws.onmessage = (event) => {
        try {
          const update: LocationUpdate = JSON.parse(event.data);
          setData(prev => ({ ...prev, location: update }));
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setData(prev => ({ ...prev, error: 'Error de conexión', connected: false }));
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setData(prev => ({ ...prev, connected: false }));
        
        // Reconnect after 5 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('Reconnecting...');
          connect();
        }, 5000);
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Error creating WebSocket:', err);
      setData(prev => ({ ...prev, error: 'No se pudo conectar', connected: false }));
    }
  }, [shipmentId]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return data;
}
