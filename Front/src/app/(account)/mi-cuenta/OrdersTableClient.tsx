'use client';

import { useState } from 'react';
import { OrderDetailModal } from '@/components/OrderDetailModal';

interface Order {
  id: number;
  order_number: string;
  total_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
}

interface OrdersTableProps {
  orders: Order[];
}

function getStatusBadge(status: string): { color: string; text: string } {
  const statusMap: Record<string, { color: string; text: string }> = {
    'PENDING': { color: 'bg-yellow-100 text-yellow-800', text: 'Pendiente' },
    'CONFIRMED': { color: 'bg-blue-100 text-blue-800', text: 'Confirmado' },
    'DISPATCHED': { color: 'bg-purple-100 text-purple-800', text: 'Despachado' },
    'IN_TRANSIT': { color: 'bg-indigo-100 text-indigo-800', text: 'En Tránsito' },
    'DELIVERED': { color: 'bg-green-100 text-green-800', text: 'Entregado' },
    'CANCELLED': { color: 'bg-red-100 text-red-800', text: 'Cancelado' },
  };
  return statusMap[status] || { color: 'bg-gray-100 text-gray-800', text: status };
}

function getPaymentBadge(status: string): { color: string; text: string } {
  const statusMap: Record<string, { color: string; text: string }> = {
    'PENDING': { color: 'bg-yellow-100 text-yellow-800', text: 'Pendiente' },
    'APPROVED': { color: 'bg-green-100 text-green-800', text: 'Aprobado' },
    'REJECTED': { color: 'bg-red-100 text-red-800', text: 'Rechazado' },
    'REFUNDED': { color: 'bg-gray-100 text-gray-800', text: 'Reembolsado' },
  };
  return statusMap[status] || { color: 'bg-gray-100 text-gray-800', text: status };
}

export function OrdersTableClient({ orders }: OrdersTableProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>('');

  const handleViewDetail = (orderId: number, orderNumber: string) => {
    setSelectedOrderId(orderId);
    setSelectedOrderNumber(orderNumber);
  };

  const handleCloseModal = () => {
    setSelectedOrderId(null);
    setSelectedOrderNumber('');
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-2 font-semibold text-gray-700">Orden</th>
              <th className="text-left py-3 px-2 font-semibold text-gray-700">Fecha</th>
              <th className="text-left py-3 px-2 font-semibold text-gray-700">Total</th>
              <th className="text-left py-3 px-2 font-semibold text-gray-700">Estado</th>
              <th className="text-left py-3 px-2 font-semibold text-gray-700">Pago</th>
              <th className="text-left py-3 px-2 font-semibold text-gray-700">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const statusBadge = getStatusBadge(order.status);
              const paymentBadge = getPaymentBadge(order.payment_status);
              return (
                <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-2 font-medium text-blue-600">
                    #{order.order_number}
                  </td>
                  <td className="py-3 px-2 text-gray-600">
                    {new Date(order.created_at).toLocaleDateString('es-CL')}
                  </td>
                  <td className="py-3 px-2 font-medium">
                    ${order.total_amount?.toLocaleString('es-CL') || 0}
                  </td>
                  <td className="py-3 px-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge.color}`}>
                      {statusBadge.text}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${paymentBadge.color}`}>
                      {paymentBadge.text}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <button
                      onClick={() => handleViewDetail(order.id, order.order_number)}
                      className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition"
                    >
                      👁️ Ver Detalle
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          orderNumber={selectedOrderNumber}
          onClose={handleCloseModal}
        />
      )}
    </>
  );
}
