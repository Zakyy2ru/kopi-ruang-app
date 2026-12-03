'use client';

import { useState } from 'react';
import { Trash2, Plus, Minus, ShoppingBag, Receipt } from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

export interface PosCartItem {
  menuId: number;
  name: string;
  price: number;
  quantity: number;
  sugarLevel?: string;
  iceLevel?: string;
  notes?: string;
}

interface OrderCartPanelProps {
  items: PosCartItem[];
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onSubmitOrder: (payload: {
    customerName: string;
    tableNumber: string;
    orderType: 'DINE_IN' | 'TAKEAWAY';
    paymentMethod: 'CASH' | 'QRIS' | 'CARD';
  }) => Promise<void>;
}

export default function OrderCartPanel({
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
}: OrderCartPanelProps) {
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [tableNumber, setTableNumber] = useState('01');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | 'CARD'>('CASH');
  const [submitting, setSubmitting] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      await onSubmitOrder({
        customerName: customerName.trim() || 'Walk-in Guest',
        tableNumber: orderType === 'DINE_IN' ? tableNumber : 'TAKEAWAY',
        orderType,
        paymentMethod,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-neutral-200/80 flex flex-col h-full overflow-hidden">
      {/* Header Keranjang */}
      <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#2D5A4C]" />
          <h2 className="font-bold text-sm text-[#1E1E1E]">Current Order</h2>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-[11px] text-red-500 hover:text-red-600 font-medium"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Info Pelanggan & Tipe Pesanan */}
      <div className="p-4 bg-[#FAF8F5] border-b border-neutral-100 space-y-2.5 text-xs">
        <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-neutral-200/70">
          <button
            type="button"
            onClick={() => setOrderType('DINE_IN')}
            className={`py-1.5 rounded-lg font-semibold transition-colors ${
              orderType === 'DINE_IN'
                ? 'bg-[#2D5A4C] text-white'
                : 'text-neutral-500 hover:text-[#1E1E1E]'
            }`}
          >
            Dine In
          </button>
          <button
            type="button"
            onClick={() => setOrderType('TAKEAWAY')}
            className={`py-1.5 rounded-lg font-semibold transition-colors ${
              orderType === 'TAKEAWAY'
                ? 'bg-[#2D5A4C] text-white'
                : 'text-neutral-500 hover:text-[#1E1E1E]'
            }`}
          >
            Takeaway
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer Name"
            className={`${
              orderType === 'DINE_IN' ? 'col-span-2' : 'col-span-3'
            } bg-white border border-neutral-200 rounded-xl px-3 py-2 focus:outline-none focus:border-[#2D5A4C]`}
          />
          {orderType === 'DINE_IN' && (
            <select
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              className="bg-white border border-neutral-200 rounded-xl px-2.5 py-2 focus:outline-none focus:border-[#2D5A4C]"
            >
              {Array.from({ length: 12 }, (_, i) => {
                const num = String(i + 1).padStart(2, '0');
                return (
                  <option key={num} value={num}>
                    Table {num}
                  </option>
                );
              })}
            </select>
          )}
        </div>
      </div>

      {/* Daftar Item */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-neutral-400 py-10">
            <ShoppingBag className="w-8 h-8 mb-2 opacity-40" />
            <p className="text-xs font-medium">Belum ada menu dipilih</p>
            <p className="text-[11px]">Klik menu di sebelah kiri untuk menambahkan</p>
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={`${item.menuId}-${idx}`}
              className="flex items-start justify-between gap-2 pb-3 border-b border-neutral-100 last:border-none"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#1E1E1E]">{item.name}</p>
                {(item.sugarLevel || item.iceLevel) && (
                  <p className="text-[10px] text-neutral-400">
                    {[item.sugarLevel, item.iceLevel].filter(Boolean).join(' • ')}
                  </p>
                )}
                <p className="text-xs font-semibold text-[#2D5A4C]">
                  {formatRupiah(item.price * item.quantity)}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(idx, -1)}
                  className="w-6 h-6 rounded-lg bg-[#FAF8F5] hover:bg-neutral-200 flex items-center justify-center text-neutral-600"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(idx, 1)}
                  className="w-6 h-6 rounded-lg bg-[#FAF8F5] hover:bg-neutral-200 flex items-center justify-center text-neutral-600"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(idx)}
                  className="w-6 h-6 rounded-lg text-neutral-400 hover:text-red-500 flex items-center justify-center ml-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Ringkasan & Metode Bayar */}
      <div className="p-4 bg-[#FAF8F5] border-t border-neutral-200/80 space-y-3 text-xs">
        <div className="space-y-1 text-neutral-600">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax (10%)</span>
            <span>{formatRupiah(tax)}</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-[#1E1E1E] pt-1 border-t border-neutral-200/80">
            <span>Total</span>
            <span>{formatRupiah(total)}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(['CASH', 'QRIS', 'CARD'] as const).map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => setPaymentMethod(method)}
              className={`py-2 rounded-xl font-semibold border transition-colors ${
                paymentMethod === method
                  ? 'bg-[#2D5A4C] text-white border-[#2D5A4C]'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
              }`}
            >
              {method}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={items.length === 0 || submitting}
          onClick={handleCheckout}
          className="w-full bg-[#2D5A4C] hover:bg-[#23473C] disabled:bg-neutral-300 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
        >
          <Receipt className="w-4 h-4" />
          <span>{submitting ? 'Processing...' : `Charge ${formatRupiah(total)}`}</span>
        </button>
      </div>
    </div>
  );
}