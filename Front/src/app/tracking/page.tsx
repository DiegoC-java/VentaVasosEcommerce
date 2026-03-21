'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TrackingView } from '@/components/TrackingView';

export default function TrackingPage() {
  const router = useRouter();
  const [trackingId, setTrackingId] = useState('');
  const [activeTrackingId, setActiveTrackingId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingId.trim()) {
      setActiveTrackingId(trackingId.trim());
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-8">
          <button
            onClick={() => router.push('/')}
            className="text-blue-600 hover:text-blue-700 mb-4"
          >
            ← Volver al inicio
          </button>
          <h1 className="text-3xl font-bold text-gray-800">🚚 Rastrear mi Pedido</h1>
        </div>

        {/* Search Form */}
        {!activeTrackingId && (
          <div className="bg-white rounded-lg shadow-md p-8 mb-8">
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Código de Seguimiento
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  placeholder="Ej: TRK-20240321-ABC123"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
                <button
                  type="submit"
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
                >
                  🔍 Rastrear
                </button>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Ingresa el código de seguimiento que recibiste en tu email de confirmación
              </p>
            </form>
          </div>
        )}

        {/* Tracking View */}
        {activeTrackingId && (
          <>
            <button
              onClick={() => setActiveTrackingId(null)}
              className="mb-4 text-gray-600 hover:text-gray-800"
            >
              ← Buscar otro envío
            </button>
            <TrackingView trackingId={activeTrackingId} />
          </>
        )}

        {/* Info Cards */}
        {!activeTrackingId && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <div className="text-4xl mb-3">📦</div>
              <h3 className="font-semibold text-gray-800 mb-2">Seguimiento en Tiempo Real</h3>
              <p className="text-sm text-gray-600">
                Observa la ubicación exacta de tu pedido en el mapa
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <div className="text-4xl mb-3">🕐</div>
              <h3 className="font-semibold text-gray-800 mb-2">ETA Estimado</h3>
              <p className="text-sm text-gray-600">
                Conoce el tiempo estimado de llegada de tu pedido
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <div className="text-4xl mb-3">🔔</div>
              <h3 className="font-semibold text-gray-800 mb-2">Notificaciones</h3>
              <p className="text-sm text-gray-600">
                Recibe actualizaciones por email y SMS
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
