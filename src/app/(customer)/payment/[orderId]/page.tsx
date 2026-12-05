'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { OrderDetail } from '@/types';
import { formatRupiah } from '@/lib/formatters';

export default function QrisPaymentPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch(`/api/orders/${orderId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Order tidak ditemukan');
        setOrder(data);
      })
      .catch((err) => setErrorMsg(err.message));
  }, [orderId]);

  const handleSimulatePaid = async () => {
    setConfirming(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: 'PAID', paymentMethod: 'QRIS' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memverifikasi pembayaran');

      router.push(`/order-status/${orderId}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses pembayaran QRIS.');
    } finally {
      setConfirming(false);
    }
  };

  if (errorMsg && !order) {
    return (
      <div className="p-6 text-center text-xs text-red-600">
        {errorMsg}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-6 text-center text-xs text-neutral-500">
        Memuat detail pembayaran QRIS...
      </div>
    );
  }

  return (
    <div className="p-6 flex-1 flex flex-col justify-between text-center">
      <div className="space-y-2 pt-2">
        <h1 className="text-2xl font-bold text-[#1E1E1E]">
          A scan away from happy.
        </h1>
        <p className="text-xs text-neutral-500">
          Pay with your favorite e-wallet or banking app.
        </p>
      </div>

      {/* QRIS Card */}
      <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-xs space-y-4 my-4">
        <div>
          <p className="text-lg font-extrabold tracking-tight text-[#1E1E1E]">QRIS</p>
          <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            KOPI &amp; RUANG
          </p>
        </div>

        <div className="flex justify-center py-2">
          <div className="p-3 bg-white rounded-2xl border border-neutral-100">
            <QRCodeSVG
              value={`KOPI-RUANG-QRIS-${order.orderCode}-${order.totalAmount}`}
              size={190}
              fgColor="#1E1E1E"
            />
          </div>
        </div>

        <p className="text-[10px] text-neutral-400">
          DEMO QR · NOT FOR REAL PAYMENT
        </p>
      </div>

      {/* Amount & Simulate Button */}
      <div className="space-y-4">
        <div>
          <p className="text-2xl font-bold text-[#2D5A4C]">
            {formatRupiah(order.totalAmount)}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">
            Order {order.orderCode} · {order.table?.label || 'Dine-in'}
          </p>
        </div>

        {errorMsg && (
          <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl">{errorMsg}</p>
        )}

        <button
          type="button"
          disabled={confirming}
          onClick={handleSimulatePaid}
          className="w-full bg-[#2D5A4C] hover:bg-[#23473C] disabled:opacity-60 text-white font-semibold text-sm py-3.5 rounded-2xl shadow-sm transition-colors"
        >
          {confirming ? 'Verifying payment...' : 'Simulate payment received'}
        </button>
        <p className="text-[10px] text-neutral-400">
          Prototype preview · No money will be charged
        </p>
      </div>
    </div>
  );
}