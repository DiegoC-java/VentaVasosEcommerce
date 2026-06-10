'use client';

import { useState, useEffect } from 'react';
import { useTracking } from '@/hooks/useTracking';

interface ShipmentInfo {
  id: number;
  tracking_id: string;
  order_id: number;
  status: string;
  current_lat?: number;
  current_lng?: number;
  dest_lat: number;
  dest_lng: number;
  estimated_eta?: string;
}

interface TrackingPageProps {
  trackingId: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export function TrackingView({ trackingId }: TrackingPageProps) {
  const [shipment, setShipment] = useState<ShipmentInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const tracking = useTracking(shipment?.id || null);

  useEffect(() => {
    loadShipmentInfo();
  }, [trackingId]);

  const loadShipmentInfo = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/shipments/by-tracking/${trackingId}`);
      const data = await response.json();
      
      if (data.success) {
        setShipment(data.data);
      } else {
        setError('Envío no encontrado');
      }
    } catch (err) {
      setError('Error al cargar información del envío');
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, { label: string; color: string; icon: string }> = {
      PENDING: { label: 'Pendiente', color: 'bg-yellow-100 text-yellow-800', icon: '' },
      PACKING: { label: 'Empaquetando', color: 'bg-blue-100 text-blue-800', icon: '' },
      DISPATCHED: { label: 'Despachado', color: 'bg-purple-100 text-purple-800', icon: '' },
      IN_TRANSIT: { label: 'En Tránsito', color: 'bg-indigo-100 text-indigo-800', icon: '' },
      DELIVERED: { label: 'Entregado', color: 'bg-green-100 text-green-800', icon: '' },
      FAILED: { label: 'Fallido', color: 'bg-red-100 text-red-800', icon: '' },
    };
    return statusMap[status] || { label: status, color: 'bg-gray-100 text-gray-800', icon: '' };
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-gray-600">Cargando información de seguimiento...</p>
      </div>
    );
  }

  if (error || !shipment) {
    return (
      <div className="text-center py-12">
        <div className="mb-4"></div>
        <h2 className="text-xl font-semibold text-gray-700 mb-2">
          {error || 'Envío no encontrado'}
        </h2>
        <p className="text-gray-500 mb-6">
          Verifica el código de seguimiento e intenta nuevamente
        </p>
      </div>
    );
  }

  const currentLat = tracking.location?.latitude || shipment.current_lat;
  const currentLng = tracking.location?.longitude || shipment.current_lng;
  const statusInfo = getStatusLabel(shipment.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Seguimiento: {trackingId}
            </h2>
            <p className="text-gray-600">Orden #{shipment.order_id}</p>
          </div>
          <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${statusInfo.color}`}>
            {statusInfo.icon} {statusInfo.label}
          </span>
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-2 text-sm">
          <div className={`w-2 h-2 rounded-full ${tracking.connected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className={tracking.connected ? 'text-green-700' : 'text-red-700'}>
            {tracking.connected ? 'Conectado en tiempo real' : 'Desconectado'}
          </span>
        </div>
      </div>

      {/* Map Container */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Ubicación Actual</h3>
        
        {currentLat && currentLng ? (
          <div className="space-y-4">
            {/* Simple map placeholder - can be replaced with Leaflet/Mapbox */}
            <div className="bg-gray-100 rounded-lg h-96 flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="mb-4"></div>
                  <p className="text-gray-600 font-medium">Ubicación en tiempo real</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Lat: {currentLat.toFixed(6)}, Lng: {currentLng.toFixed(6)}
                  </p>
                  {tracking.location && (
                    <p className="text-xs text-green-600 mt-2">
                      ● Actualizado ahora
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Location Details */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Latitud</p>
                <p className="font-semibold">{currentLat.toFixed(6)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Longitud</p>
                <p className="font-semibold">{currentLng.toFixed(6)}</p>
              </div>
              {tracking.location?.speed && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Velocidad</p>
                  <p className="font-semibold">{tracking.location.speed.toFixed(1)} km/h</p>
                </div>
              )}
              {tracking.location?.accuracy && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Precisión</p>
                  <p className="font-semibold">{tracking.location.accuracy.toFixed(0)}m</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 rounded-lg p-12 text-center">
            <div className="mb-3"></div>
            <p className="text-gray-600">Esperando actualización de ubicación...</p>
            <p className="text-sm text-gray-500 mt-2">
              El conductor aún no ha iniciado el seguimiento
            </p>
          </div>
        )}
      </div>

      {/* ETA Info */}
      {shipment.estimated_eta && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center gap-3">
            <div className="text-sm font-semibold text-blue-700 uppercase tracking-wide">ETA</div>
            <div>
              <p className="font-semibold text-blue-900">Entrega Estimada</p>
              <p className="text-blue-700">
                {new Date(shipment.estimated_eta).toLocaleString('es-CL', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Last Update */}
      {tracking.location && (
        <div className="bg-gray-50 rounded-lg p-4 text-center text-sm text-gray-600">
          Última actualización: {new Date(tracking.location.timestamp).toLocaleTimeString('es-CL')}
        </div>
      )}
    </div>
  );
}
