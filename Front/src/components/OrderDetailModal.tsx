'use client';

import { useState, useEffect } from 'react';
import { getAuthToken } from '@/lib/auth-client';
import { API_BASE_URL } from '@/lib/api-config';

interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
  product_name?: string;
  product_image?: string;
}

interface Order {
  id: number;
  order_number: string;
  total_amount: number;
  shipping_cost?: number;
  tax_amount?: number;
  status: string;
  payment_status: string;
  delivery_address?: string;
  region?: string;
  created_at: string;
  estimated_delivery?: string;
}

interface OrderDetailModalProps {
  orderId: number;
  orderNumber: string;
  onClose: () => void;
}

export function OrderDetailModal({ orderId, orderNumber, onClose }: OrderDetailModalProps) {
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrderDetail();
  }, [orderId]);

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      
      if (!token) {
        setError('No autenticado');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al cargar el detalle de la orden');
      }

      const data = await response.json();
      
      if (data.success) {
        setOrder(data.data.order);
        setItems(data.data.items || []);
      } else {
        setError(data.error?.message || 'Error al cargar los datos');
      }
    } catch (err: any) {
      setError(err.message || 'Error al cargar el detalle');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      'PENDING': { color: 'bg-yellow-100 text-yellow-800', text: 'Pendiente' },
      'CONFIRMED': { color: 'bg-blue-100 text-blue-800', text: 'Confirmado' },
      'DISPATCHED': { color: 'bg-purple-100 text-purple-800', text: 'Despachado' },
      'IN_TRANSIT': { color: 'bg-indigo-100 text-indigo-800', text: 'En Tránsito' },
      'DELIVERED': { color: 'bg-green-100 text-green-800', text: 'Entregado' },
      'CANCELLED': { color: 'bg-red-100 text-red-800', text: 'Cancelado' },
    };
    return statusMap[status] || { color: 'bg-gray-100 text-gray-800', text: status };
  };

  const getPaymentBadge = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      'PENDING': { color: 'bg-yellow-100 text-yellow-800', text: 'Pendiente' },
      'APPROVED': { color: 'bg-green-100 text-green-800', text: 'Aprobado' },
      'REJECTED': { color: 'bg-red-100 text-red-800', text: 'Rechazado' },
      'REFUNDED': { color: 'bg-gray-100 text-gray-800', text: 'Reembolsado' },
    };
    return statusMap[status] || { color: 'bg-gray-100 text-gray-800', text: status };
  };

  if (!order && loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-4xl w-full mx-4">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Cargando detalle...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-4xl w-full mx-4">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const statusBadge = getStatusBadge(order.status);
  const paymentBadge = getPaymentBadge(order.payment_status);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full my-8">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-800">
            Detalle de Orden #{orderNumber}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Estado de la Orden</p>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusBadge.color}`}>
                {statusBadge.text}
              </span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Estado del Pago</p>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${paymentBadge.color}`}>
                {paymentBadge.text}
              </span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Fecha de Compra</p>
              <p className="font-medium">{new Date(order.created_at).toLocaleString('es-CL')}</p>
            </div>
            {order.estimated_delivery && (
              <div>
                <p className="text-sm text-gray-500">Entrega Estimada</p>
                <p className="font-medium">{new Date(order.estimated_delivery).toLocaleDateString('es-CL')}</p>
              </div>
            )}
          </div>

          {order.delivery_address && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Dirección de Entrega</h3>
              <p className="text-gray-700">{order.delivery_address}</p>
              {order.region && <p className="text-gray-600 text-sm mt-1">{order.region}</p>}
            </div>
          )}

          <div>
            <h3 className="font-semibold text-gray-800 mb-4">Productos</h3>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg">
                  {item.product_image ? (
                    <img
                      src={item.product_image}
                      alt={item.product_name || 'Producto'}
                      className="w-16 h-16 object-cover rounded"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-[#F3F4F6] rounded flex items-center justify-center text-xs text-[#9CA3AF] font-medium">
                      IMG
                    </div>
                  )}
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800">
                      {item.product_name || `Producto #${item.product_id}`}
                    </h4>
                    <p className="text-sm text-gray-600">
                      Cantidad: {item.quantity} × ${item.unit_price.toLocaleString('es-CL')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-blue-600">
                      ${item.subtotal.toLocaleString('es-CL')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex justify-between items-center text-lg">
              <span className="font-semibold text-gray-800">Total:</span>
              <span className="font-bold text-2xl text-blue-600">
                ${order.total_amount.toLocaleString('es-CL')}
              </span>
            </div>
            {order.shipping_cost !== undefined && order.shipping_cost > 0 && (
              <p className="text-sm text-gray-500 mt-1 text-right">
                (Incluye ${order.shipping_cost.toLocaleString('es-CL')} de envío)
              </p>
            )}
            {order.tax_amount !== undefined && order.tax_amount > 0 && (
              <p className="text-sm text-gray-500 text-right">
                (Incluye ${order.tax_amount.toLocaleString('es-CL')} de IVA)
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
