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
    PENDING:    { color: 'bg-yellow-50 text-yellow-700 border-yellow-200', text: 'Pendiente' },
    CONFIRMED:  { color: 'bg-blue-50 text-blue-700 border-blue-200',       text: 'Confirmado' },
    DISPATCHED: { color: 'bg-purple-50 text-purple-700 border-purple-200', text: 'Despachado' },
    IN_TRANSIT: { color: 'bg-indigo-50 text-indigo-700 border-indigo-200', text: 'En Tránsito' },
    DELIVERED:  { color: 'bg-green-50 text-green-700 border-green-200',    text: 'Entregado' },
    CANCELLED:  { color: 'bg-red-50 text-red-700 border-red-200',          text: 'Cancelado' },
  };
  return statusMap[status] || { color: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]', text: status };
}

function getPaymentBadge(status: string): { color: string; text: string } {
  const statusMap: Record<string, { color: string; text: string }> = {
    PENDING:   { color: 'bg-yellow-50 text-yellow-700 border-yellow-200', text: 'Pendiente' },
    APPROVED:  { color: 'bg-green-50 text-green-700 border-green-200',    text: 'Aprobado' },
    REJECTED:  { color: 'bg-red-50 text-red-700 border-red-200',          text: 'Rechazado' },
    REFUNDED:  { color: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',  text: 'Reembolsado' },
  };
  return statusMap[status] || { color: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]', text: status };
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
      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-[#E5E7EB]">
              {['Orden', 'Fecha', 'Total', 'Estado', 'Pago', 'Acciones'].map((h) => (
                <th key={h} className="text-left py-3 px-4 font-semibold text-[#6B7280] text-xs uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((order, idx) => {
              const statusBadge = getStatusBadge(order.status);
              const paymentBadge = getPaymentBadge(order.payment_status);
              return (
                <tr
                  key={order.id}
                  className={`border-b border-[#F3F4F6] hover:bg-[#F9FAFB] transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-[#F9FAFB]'}`}
                >
                  <td className="py-4 px-4">
                    <span className="font-bold text-[#111827]">#{order.order_number}</span>
                  </td>
                  <td className="py-4 px-4 text-[#6B7280] text-sm">
                    {new Date(order.created_at).toLocaleDateString('es-CL', {
                      day: '2-digit', month: 'short', year: 'numeric',
                    })}
                  </td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-[#111827]">
                      ${order.total_amount?.toLocaleString('es-CL') || 0}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-block px-3 py-1 rounded text-xs font-semibold border ${statusBadge.color}`}>
                      {statusBadge.text}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-block px-3 py-1 rounded text-xs font-semibold border ${paymentBadge.color}`}>
                      {paymentBadge.text}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <button
                      onClick={() => handleViewDetail(order.id, order.order_number)}
                      className="px-4 py-2 bg-[#FACC15] text-[#000000] text-sm font-medium rounded hover:bg-[#EAB308] transition"
                    >
                      Ver Detalle
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-3">
        {orders.map((order) => {
          const statusBadge = getStatusBadge(order.status);
          const paymentBadge = getPaymentBadge(order.payment_status);
          return (
            <div
              key={order.id}
              className="bg-[#F9FAFB] rounded border border-[#E5E7EB] p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-bold text-[#111827]">#{order.order_number}</span>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    {new Date(order.created_at).toLocaleDateString('es-CL', {
                      day: '2-digit', month: 'long', year: 'numeric',
                    })}
                  </p>
                </div>
                <span className="font-bold text-[#111827]">
                  ${order.total_amount?.toLocaleString('es-CL') || 0}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-3">
                <span className={`inline-block px-2 py-1 rounded text-xs font-semibold border ${statusBadge.color}`}>
                  {statusBadge.text}
                </span>
                <span className={`inline-block px-2 py-1 rounded text-xs font-semibold border ${paymentBadge.color}`}>
                  {paymentBadge.text}
                </span>
              </div>

              <button
                onClick={() => handleViewDetail(order.id, order.order_number)}
                className="w-full px-4 py-2.5 bg-[#FACC15] text-[#000000] text-sm font-semibold rounded hover:bg-[#EAB308] transition"
              >
                Ver Detalle
              </button>
            </div>
          );
        })}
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
