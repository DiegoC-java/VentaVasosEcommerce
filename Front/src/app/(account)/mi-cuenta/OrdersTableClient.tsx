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

function getStatusBadge(status: string): { color: string; text: string; icon: string } {
  const statusMap: Record<string, { color: string; text: string; icon: string }> = {
    'PENDING': { 
      color: 'bg-yellow-50 text-yellow-700 border-yellow-200', 
      text: 'Pendiente',
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    'CONFIRMED': { 
      color: 'bg-blue-50 text-blue-700 border-blue-200', 
      text: 'Confirmado',
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    'DISPATCHED': { 
      color: 'bg-purple-50 text-purple-700 border-purple-200', 
      text: 'Despachado',
      icon: 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4'
    },
    'IN_TRANSIT': { 
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200', 
      text: 'En Tránsito',
      icon: 'M13 10V3L4 14h7v7l9-11h-7z'
    },
    'DELIVERED': { 
      color: 'bg-green-50 text-green-700 border-green-200', 
      text: 'Entregado',
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    'CANCELLED': { 
      color: 'bg-red-50 text-red-700 border-red-200', 
      text: 'Cancelado',
      icon: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
    },
  };
  return statusMap[status] || { color: 'bg-gray-50 text-gray-700 border-gray-200', text: status, icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' };
}

function getPaymentBadge(status: string): { color: string; text: string; icon: string } {
  const statusMap: Record<string, { color: string; text: string; icon: string }> = {
    'PENDING': { 
      color: 'bg-yellow-50 text-yellow-700 border-yellow-200', 
      text: 'Pendiente',
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    'APPROVED': { 
      color: 'bg-green-50 text-green-700 border-green-200', 
      text: 'Aprobado',
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    'REJECTED': { 
      color: 'bg-red-50 text-red-700 border-red-200', 
      text: 'Rechazado',
      icon: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    'REFUNDED': { 
      color: 'bg-gray-50 text-gray-700 border-gray-200', 
      text: 'Reembolsado',
      icon: 'M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6'
    },
  };
  return statusMap[status] || { color: 'bg-gray-50 text-gray-700 border-gray-200', text: status, icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' };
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
      {/* Desktop Table View */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="text-left py-4 px-4 font-bold text-gray-700 text-sm uppercase tracking-wider">Orden</th>
              <th className="text-left py-4 px-4 font-bold text-gray-700 text-sm uppercase tracking-wider">Fecha</th>
              <th className="text-left py-4 px-4 font-bold text-gray-700 text-sm uppercase tracking-wider">Total</th>
              <th className="text-left py-4 px-4 font-bold text-gray-700 text-sm uppercase tracking-wider">Estado Pedido</th>
              <th className="text-left py-4 px-4 font-bold text-gray-700 text-sm uppercase tracking-wider">Estado Pago</th>
              <th className="text-left py-4 px-4 font-bold text-gray-700 text-sm uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order, idx) => {
              const statusBadge = getStatusBadge(order.status);
              const paymentBadge = getPaymentBadge(order.payment_status);
              return (
                <tr 
                  key={order.id} 
                  className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                >
                  <td className="py-4 px-4">
                    <span className="font-bold text-indigo-600 text-base">
                      #{order.order_number}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-gray-600">
                    {new Date(order.created_at).toLocaleDateString('es-CL', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-gray-900 text-base">
                      ${order.total_amount?.toLocaleString('es-CL') || 0}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${statusBadge.color}`}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={statusBadge.icon}/>
                      </svg>
                      {statusBadge.text}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${paymentBadge.color}`}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={paymentBadge.icon}/>
                      </svg>
                      {paymentBadge.text}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <button
                      onClick={() => handleViewDetail(order.id, order.order_number)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-all shadow-sm hover:shadow-md"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                      </svg>
                      Ver Detalle
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4">
        {orders.map((order) => {
          const statusBadge = getStatusBadge(order.status);
          const paymentBadge = getPaymentBadge(order.payment_status);
          return (
            <div 
              key={order.id} 
              className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-bold text-indigo-600 text-lg">
                    #{order.order_number}
                  </span>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {new Date(order.created_at).toLocaleDateString('es-CL', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>
                <span className="font-bold text-gray-900 text-lg">
                  ${order.total_amount?.toLocaleString('es-CL') || 0}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${statusBadge.color}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={statusBadge.icon}/>
                  </svg>
                  {statusBadge.text}
                </span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${paymentBadge.color}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={paymentBadge.icon}/>
                  </svg>
                  {paymentBadge.text}
                </span>
              </div>

              <button
                onClick={() => handleViewDetail(order.id, order.order_number)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-all shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                </svg>
                Ver Detalle Completo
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
