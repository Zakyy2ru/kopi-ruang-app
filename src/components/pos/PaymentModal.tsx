'use client';

import { useEffect, useState } from 'react';
import { X, QrCode, Banknote, CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

export interface PaymentConfirmationPayload {
  method: 'QRIS' | 'CASHIER_CASH' | 'CASHIER_CARD';
  cashReceived?: number;
  changeAmount?: number;
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderSummary: {
    orderCode: string;
    tableLabel: string;
    customerName: string;
    totalAmount: number;
    defaultMethod?: 'QRIS' | 'CASHIER_CASH' | 'CASHIER_CARD';
  } | null;
  onConfirmPayment: (payload: PaymentConfirmationPayload) => Promise<void>;
}

export function PaymentModal({
  isOpen,
  onClose,
  orderSummary,
  onConfirmPayment,
}: PaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<
    'QRIS' | 'CASHIER_CASH' | 'CASHIER_CARD'
  >('CASHIER_CASH');
  const [cashInput, setCashInput] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const totalAmount = orderSummary?.totalAmount || 0;

  // Reset setiap kali modal dibuka untuk order baru
  useEffect(() => {
    if (isOpen && orderSummary) {
      setSelectedMethod(orderSummary.defaultMethod || 'CASHIER_CASH');
      setCashInput(String(orderSummary.totalAmount));
    }
  }, [isOpen, orderSummary]);

  if (!isOpen || !orderSummary) return null;

  const parsedCash = Number(cashInput.replace(/\D/g, '')) || 0;
  const changeAmount = Math.max(0, parsedCash - totalAmount);
  const isCashInsufficient =
    selectedMethod === 'CASHIER_CASH' && parsedCash < totalAmount;

  // Pilihan nominal cepat yang relevan dengan total tagihan
  const quickAmounts = Array.from(
    new Set(
      [
        totalAmount,
        Math.ceil(totalAmount / 10000) * 10000,
        50000,
        100000,
        150000,
        200000,
      ].filter((amt) => amt >= totalAmount)
    )
  ).slice(0, 4);

  const handleConfirm = async () => {
    if (submitting || isCashInsufficient) return;
    setSubmitting(true);
    try {
      await onConfirmPayment({
        method: selectedMethod,
        cashReceived: selectedMethod === 'CASHIER_CASH' ? parsedCash : undefined,
        changeAmount: selectedMethod === 'CASHIER_CASH' ? changeAmount : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3.5">
          <div>
            <h2 className="text-base font-bold text-[#1E1E1E]">Confirm Payment</h2>
            <p className="text-xs text-neutral-500">
              {orderSummary.orderCode} · {orderSummary.tableLabel} ({orderSummary.customerName})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center text-neutral-500 hover:text-black"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Total Tagihan */}
        <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-neutral-200/70 text-center">
          <p className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
            Total Tagihan
          </p>
          <p className="text-3xl font-extrabold text-[#1E1E1E] mt-1">
            {formatRupiah(totalAmount)}
          </p>
        </div>

        {/* Pilihan Metode Pembayaran */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-neutral-600">
            Pilih Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'CASHIER_CASH', label: 'Cash', icon: Banknote },
              { id: 'QRIS', label: 'QRIS', icon: QrCode },
              { id: 'CASHIER_CARD', label: 'Debit / Card', icon: CreditCard },
            ].map((item) => {
              const Icon = item.icon;
              const active = selectedMethod === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedMethod(item.id as any)}
                  className={`py-3 px-2 rounded-2xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[#2D5A4C] text-white border-[#2D5A4C] shadow-xs'
                      : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Kalkulator Kembalian Tunai (Khusus Metode Cash) */}
        {selectedMethod === 'CASHIER_CASH' && (
          <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-neutral-200/80 space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#1E1E1E]">
                Uang Tunai Diterima (Cash)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={parsedCash > 0 ? parsedCash.toLocaleString('id-ID') : ''}
                  onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="0"
                  className="w-full bg-white border border-neutral-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-extrabold text-[#1E1E1E] focus:outline-none focus:border-[#2D5A4C]"
                />
              </div>
            </div>

            {/* Tombol Nominal Cepat */}
            <div className="flex flex-wrap gap-1.5">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashInput(String(amt))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    parsedCash === amt
                      ? 'bg-[#2D5A4C]/10 border-[#2D5A4C] text-[#2D5A4C]'
                      : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  {amt === totalAmount ? 'Uang Pas' : formatRupiah(amt)}
                </button>
              ))}
            </div>

            {/* Output Kembalian / Status Kurang */}
            <div className="pt-2.5 border-t border-neutral-200/80 flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-600">
                Kembalian (Change)
              </span>
              {isCashInsufficient ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Kurang {formatRupiah(totalAmount - parsedCash)}
                </span>
              ) : (
                <span className="text-base font-extrabold text-emerald-700">
                  {formatRupiah(changeAmount)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Tombol Konfirmasi */}
        <button
          type="button"
          disabled={submitting || isCashInsufficient}
          onClick={handleConfirm}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#2D5A4C] hover:bg-[#23473C] disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {submitting
              ? 'Memproses...'
              : `Selesaikan Pembayaran · ${formatRupiah(totalAmount)}`}
          </span>
        </button>
      </div>
    </div>
  );
}