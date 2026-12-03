'use client';

import { useEffect, useRef, useState } from 'react';
import { BellRing, ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { OrderDetail } from '@/types';
import { formatRupiah } from '@/lib/formatters';

interface IncomingQrBannerProps {
  incomingOrders: OrderDetail[];
  onReviewOrder: (order: OrderDetail) => void;
}

// Generator suara bel kasir 2 nada ("Ding-Dong") via Web Audio API
function playCashierBell() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.25 },    // Nada tinggi (A5)
      { freq: 659.25, start: 0.22, duration: 0.45 }, // Nada rendah (E5)
    ];

    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.35, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + start);
      osc.stop(now + start + duration);
    });
  } catch {
    // Abaikan jika browser memblokir audio sebelum ada interaksi klik
  }
}

export function IncomingQrBanner({
  incomingOrders,
  onReviewOrder,
}: IncomingQrBannerProps) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const announcedIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!incomingOrders || incomingOrders.length === 0) return;

    // Cek apakah ada ID pesanan QR baru yang belum pernah dibunyikan
    let hasNewOrder = false;
    incomingOrders.forEach((order) => {
      if (!announcedIdsRef.current.has(order.id)) {
        announcedIdsRef.current.add(order.id);
        hasNewOrder = true;
      }
    });

    if (hasNewOrder && soundEnabled) {
      playCashierBell();
    }
  }, [incomingOrders, soundEnabled]);

  const handleToggleSound = () => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    // Bunyikan preview singkat saat kasir mengaktifkan suara
    if (nextState) {
      playCashierBell();
    }
  };

  if (!incomingOrders || incomingOrders.length === 0) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleToggleSound}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
            soundEnabled
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
              : 'bg-white text-neutral-400 border-neutral-200/80'
          }`}
          title="Klik untuk menguji / mematikan suara notifikasi pesanan QR"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5" />
              <span>QR Sound Alert: ON</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5" />
              <span>QR Sound Alert: MUTED</span>
            </>
          )}
        </button>
      </div>
    );
  }

  const latest = incomingOrders[0];
  const tableLabel = latest.table?.label || 'Dine-in';

  return (
    <div className="bg-[#2D5A4C] text-white px-4 py-3 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <BellRing className="w-4 h-4 text-amber-300 animate-bounce" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold">
              A little buzz from {tableLabel}
            </span>
            {incomingOrders.length > 1 && (
              <span className="text-[10px] bg-amber-400 text-[#1E1E1E] font-bold px-2 py-0.5 rounded-full">
                +{incomingOrders.length - 1} waiting
              </span>
            )}
          </div>
          <p className="text-[11px] text-white/80">
            {latest.customerName} ({latest.orderCode}) ·{' '}
            <span className="font-semibold text-white">
              {formatRupiah(latest.totalAmount)}
            </span>{' '}
            ·{' '}
            {latest.paymentStatus === 'PAID'
              ? 'Already Paid (QRIS)'
              : 'Pay at Cashier'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleSound}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          title={soundEnabled ? 'Matikan suara notif' : 'Nyalakan suara notif'}
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4 text-white/60" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onReviewOrder(latest)}
          className="bg-white text-[#2D5A4C] hover:bg-neutral-100 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
        >
          <span>Review Order</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default IncomingQrBanner;