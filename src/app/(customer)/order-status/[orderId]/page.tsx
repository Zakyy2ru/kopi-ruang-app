'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Check, Banknote } from 'lucide-react';
import { OrderDetail } from '@/types';
import { formatRupiah } from '@/lib/formatters';

export default function OrderStatusPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);

  useEffect(() => {
    const fetchOrder = () => {
      fetch(`/api/orders/${orderId}`)
        .then((res) => res.json())
        .then((data) => setOrder(data));
    };

    fetchOrder();
    const timer = setInterval(fetchOrder, 4000);
    return () => clearInterval(timer);
  }, [orderId]);

  if (!order) {
    return (
      <div className="p-6 text-center text-xs text-neutral-500">
        Memuat status pesanan...
      </div>
    );
  }

  const isPaid = order.paymentStatus === 'PAID';
  const totalItems = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="p-6 flex-1 flex flex-col justify-between">
      <div className="space-y-6 pt-4 text-center">
        {/* Check Icon */}
        <div className="w-16 h-16 rounded-full bg-[#2D5A4C]/10 flex items-center justify-center mx-auto">
          <div className="w-11 h-11 rounded-full bg-[#2D5A4C] text-white flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[#1E1E1E]">
            You&apos;re in good hands.
          </h1>
          <p className="text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
            Thanks, {order.customerName}. We&apos;ve sent your order to our team. Take a breath, settle in.
          </p>
        </div>

        {/* Order Card */}
        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 text-left space-y-4 shadow-xs">
          <div className="flex items-start justify-between pb-3 border-b border-neutral-100">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                YOUR ORDER
              </span>
              <p className="text-xl font-extrabold text-[#2D5A4C] mt-0.5">
                {order.orderCode}
              </p>
            </div>
            <span className="bg-[#FAF8F5] text-[#1E1E1E] text-xs font-semibold px-3 py-1 rounded-lg border border-neutral-200/70">
              {order.table?.label || 'Dine-in'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-500">{totalItems} items · Dine-in</span>
              <span className="font-bold text-[#1E1E1E]">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Payment</span>
              <span className="font-semibold text-[#2D5A4C]">
                {order.paymentMethod === 'QRIS'
                  ? `QRIS · ${isPaid ? 'Paid' : 'Pending'}`
                  : isPaid
                  ? 'Cashier · Paid'
                  : 'Pay at Cashier'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Kitchen Status</span>
              <span className="font-semibold text-[#C86D51]">{order.status}</span>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400 pt-1">
            Please keep your order number handy.
          </p>
        </div>

        {/* Payment Notice Banner */}
        <div
          className={`rounded-2xl p-4 flex items-center gap-3 text-left ${
            isPaid ? 'bg-[#2D5A4C]/10' : 'bg-[#C86D51]/10'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isPaid
                ? 'bg-[#2D5A4C]/15 text-[#2D5A4C]'
                : 'bg-[#C86D51]/15 text-[#C86D51]'
            }`}
          >
            <Banknote className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#1E1E1E]">
              {isPaid
                ? 'Your payment is confirmed.'
                : "Pay at the cashier when you're ready."}
            </p>
            <p className="text-[11px] text-neutral-600 mt-0.5">
              {isPaid
                ? "You're all set. We'll bring your order over."
                : 'Your table is saved. No need to order again.'}
            </p>
          </div>
        </div>
      </div>

      {/* Back to Menu */}
      <div className="pt-6 space-y-2 text-center">
        <Link
          href={`/menu?table=${order.table?.number || '04'}`}
          className="block w-full bg-[#2D5A4C] hover:bg-[#23473C] text-white font-semibold text-sm py-3.5 rounded-2xl transition-colors"
        >
          Back to menu
        </Link>
        <p className="text-[10px] text-neutral-400">
          Made with care. Enjoy your moment.
        </p>
      </div>
    </div>
  );
}