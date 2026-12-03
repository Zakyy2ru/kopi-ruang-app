'use client';

import { useEffect, useState } from 'react';
import { OrderDetail } from '@/types';
import { formatRupiah } from '@/lib/formatters';

const COLUMNS = [
  { status: 'NEW', title: 'New QR & POS Orders', badgeColor: 'bg-[#C86D51] text-white', nextStatus: 'PREPARING', nextLabel: 'Accept & Cook' },
  { status: 'PREPARING', title: 'Preparing', badgeColor: 'bg-amber-500 text-white', nextStatus: 'READY', nextLabel: 'Mark Ready' },
  { status: 'READY', title: 'Ready to Serve', badgeColor: 'bg-[#2D5A4C] text-white', nextStatus: 'SERVED', nextLabel: 'Complete & Served' },
];

export default function QrQueuePage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);

  const fetchOrders = async () => {
    const res = await fetch('/api/orders?active=true');
    const data = await res.json();
    if (Array.isArray(data)) setOrders(data);
  };

  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleAdvanceStatus = async (orderId: number, nextStatus: string) => {
    await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    fetchOrders();
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E1E1E]">Live Order Queue (KDS)</h1>
        <p className="text-xs text-neutral-500">
          Pantau pesanan masuk dari QR meja maupun kasir secara real-time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {COLUMNS.map((col) => {
          const colOrders = orders.filter((o) => o.status === col.status);
          return (
            <div key={col.status} className="bg-white/60 rounded-2xl p-4 border border-neutral-200/80 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1E1E1E]">{col.title}</h2>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${col.badgeColor}`}>
                  {colOrders.length}
                </span>
              </div>

              <div className="space-y-3">
                {colOrders.length === 0 ? (
                  <p className="text-xs text-neutral-400 text-center py-8">
                    Tidak ada antrean
                  </p>
                ) : (
                  colOrders.map((ord) => (
                    <div key={ord.id} className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-base font-extrabold text-[#1E1E1E]">
                            {ord.table?.label || 'Takeaway'}
                          </span>
                          <p className="text-[11px] text-neutral-500">
                            {ord.orderCode} · {ord.customerName}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-1 rounded-lg ${
                            ord.paymentStatus === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {ord.paymentStatus === 'PAID' ? 'PAID' : 'UNPAID'}
                        </span>
                      </div>

                      <ul className="space-y-1.5 border-y border-neutral-100 py-2.5 text-xs">
                        {ord.items.map((item) => (
                          <li key={item.id}>
                            <span className="font-bold">{item.quantity}x</span>{' '}
                            {item.menu.name}
                            {(item.iceLevel || item.sugarLevel) && (
                              <span className="block text-[11px] text-neutral-400 pl-4">
                                {[item.iceLevel, item.sugarLevel].filter(Boolean).join(' · ')}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#2D5A4C]">
                          {formatRupiah(ord.totalAmount)}
                        </span>
                        <button
                          onClick={() => handleAdvanceStatus(ord.id, col.nextStatus)}
                          className="bg-[#2D5A4C] hover:bg-[#23473C] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
                        >
                          {col.nextLabel}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}