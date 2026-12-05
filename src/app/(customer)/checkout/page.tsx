'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, QrCode, Banknote, ArrowRight, Minus, Plus } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { formatRupiah } from '@/lib/formatters';

export default function CustomerCheckoutPage() {
  const router = useRouter();
  const {
    tableNumber,
    customerName,
    setCustomerName,
    items,
    updateQuantity,
    clearCart,
    getSubtotal,
    getTaxAmount,
    getTotalAmount,
  } = useCartStore();

  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'CASHIER_CASH'>('QRIS');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [stockMap, setStockMap] = useState<Record<number, number>>({});

  useEffect(() => {
    fetch('/api/menus', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const map: Record<number, number> = {};
          data.forEach((m: any) => {
            map[m.id] = m.isAvailable ? m.stock : 0;
          });
          setStockMap(map);
        }
      })
      .catch(() => {});
  }, []);

  const subtotal = getSubtotal();
  const taxAmount = getTaxAmount();
  const totalAmount = getTotalAmount();

  // Hitung total quantity per menuId di seluruh baris keranjang
  const getTotalQtyInCart = (menuId: number) =>
    items
      .filter((i) => i.menuId === menuId)
      .reduce((sum, i) => sum + i.quantity, 0);

  const handlePlaceOrder = async () => {
    if (!customerName.trim()) {
      setErrorMsg('Silakan isi nama kamu terlebih dahulu agar pesanan mudah diantar.');
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          tableNumber,
          orderType: 'DINE_IN',
          orderSource: 'QR_SELF_ORDER',
          paymentMethod,
          items: items.map((i) => ({
            menuId: i.menuId,
            quantity: i.quantity,
            unitPrice: i.price,
            sugarLevel: i.sugarLevel,
            iceLevel: i.iceLevel,
            itemNote: i.itemNote,
          })),
        }),
      });

      const createdOrder = await res.json();
      if (!res.ok) throw new Error(createdOrder.error || 'Gagal membuat pesanan');

      clearCart();

      if (paymentMethod === 'QRIS') {
        router.push(`/payment/${createdOrder.id}`);
      } else {
        router.push(`/order-status/${createdOrder.id}`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat memproses pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="p-6 flex-1 flex flex-col items-center justify-center text-center space-y-4">
        <p className="text-sm text-neutral-500">Keranjang pesanan kamu masih kosong.</p>
        <Link
          href={`/menu?table=${tableNumber}`}
          className="bg-[#2D5A4C] text-white text-xs font-semibold px-5 py-3 rounded-xl"
        >
          Kembali ke Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-5 flex-1 flex flex-col justify-between">
      <div className="space-y-5">
        {/* Top Bar */}
        <div className="flex items-center gap-3">
          <Link
            href={`/menu?table=${tableNumber}`}
            className="w-9 h-9 rounded-xl bg-white border border-neutral-200/80 flex items-center justify-center text-[#1E1E1E]"
          >
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-[#1E1E1E]">Your order</h1>
            <p className="text-xs text-neutral-500">Table {tableNumber} · Dine-in</p>
          </div>
        </div>

        {/* Itemized List */}
        <div className="bg-white rounded-2xl p-4 border border-neutral-200/70 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1E1E1E]">
              A little happiness, coming up.
            </span>
            <span className="text-[11px] font-semibold text-neutral-400">
              {items.reduce((s, i) => s + i.quantity, 0)} ITEMS
            </span>
          </div>

          <div className="divide-y divide-neutral-100">
            {items.map((item) => {
              const availableStock = stockMap[item.menuId];
              const totalInCart = getTotalQtyInCart(item.menuId);
              const reachedMaxStock =
                typeof availableStock === 'number' && totalInCart >= availableStock;

              return (
                <div key={item.cartItemId} className="py-3 first:pt-0 last:pb-0 flex gap-3">
                  <img
                    src={item.imageUrl || ''}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover bg-neutral-100 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#1E1E1E] truncate">
                        {item.name}
                      </h3>
                      <span className="text-xs font-bold text-[#1E1E1E] shrink-0">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </div>

                    {(item.iceLevel || item.sugarLevel) && (
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        {[item.iceLevel, item.sugarLevel].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {item.itemNote && (
                      <p className="text-[10px] text-[#C86D51] mt-0.5 italic">
                        &ldquo;{item.itemNote}&rdquo;
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center gap-2.5 bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-neutral-200/70">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, -1)}
                          className="text-neutral-600"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={reachedMaxStock}
                          onClick={() => updateQuantity(item.cartItemId, 1)}
                          className="text-[#2D5A4C] disabled:text-neutral-300 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {typeof availableStock === 'number' && availableStock <= 3 && (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                          Sisa stok: {availableStock}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Customer Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#1E1E1E] block">
            What should we call you?
          </label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Nadia"
            className="w-full bg-white border border-neutral-200/80 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-[#2D5A4C]"
          />
          <p className="text-[11px] text-neutral-400">
            So we can bring your order to the right person.
          </p>
        </div>

        {/* Payment Method */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#1E1E1E] block">
            How would you like to pay?
          </span>

          <button
            type="button"
            onClick={() => setPaymentMethod('QRIS')}
            className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
              paymentMethod === 'QRIS'
                ? 'bg-[#2D5A4C]/5 border-[#2D5A4C]'
                : 'bg-white border-neutral-200/80'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#2D5A4C]/10 text-[#2D5A4C] flex items-center justify-center">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#1E1E1E]">QRIS Instant Pay</p>
                <p className="text-[11px] text-neutral-500">
                  Scan &amp; pay with any e-wallet
                </p>
              </div>
            </div>
            <div
              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                paymentMethod === 'QRIS' ? 'border-[#2D5A4C]' : 'border-neutral-300'
              }`}
            >
              {paymentMethod === 'QRIS' && (
                <div className="w-2 h-2 rounded-full bg-[#2D5A4C]" />
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('CASHIER_CASH')}
            className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
              paymentMethod === 'CASHIER_CASH'
                ? 'bg-[#2D5A4C]/5 border-[#2D5A4C]'
                : 'bg-white border-neutral-200/80'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#C86D51]/10 text-[#C86D51] flex items-center justify-center">
                <Banknote className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#1E1E1E]">Pay at Cashier</p>
                <p className="text-[11px] text-neutral-500">
                  Settle up at the counter
                </p>
              </div>
            </div>
            <div
              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                paymentMethod === 'CASHIER_CASH'
                  ? 'border-[#2D5A4C]'
                  : 'border-neutral-300'
              }`}
            >
              {paymentMethod === 'CASHIER_CASH' && (
                <div className="w-2 h-2 rounded-full bg-[#2D5A4C]" />
              )}
            </div>
          </button>
        </div>

        {/* Bill Details */}
        <div className="space-y-2 pt-2 border-t border-neutral-200/70 text-xs">
          <div className="flex justify-between text-neutral-500">
            <span>Subtotal</span>
            <span className="font-medium text-[#1E1E1E]">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-neutral-500">
            <span>PB1 tax (10%)</span>
            <span className="font-medium text-[#1E1E1E]">{formatRupiah(taxAmount)}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-neutral-200/70">
            <span className="text-sm font-bold text-[#1E1E1E]">Total</span>
            <span className="text-lg font-bold text-[#2D5A4C]">
              {formatRupiah(totalAmount)}
            </span>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl">{errorMsg}</p>
        )}
      </div>

      {/* Submit CTA */}
      <div className="pt-4">
        <button
          type="button"
          disabled={submitting}
          onClick={handlePlaceOrder}
          className="w-full bg-[#2D5A4C] hover:bg-[#23473C] disabled:opacity-60 text-white font-semibold text-sm py-3.5 px-5 rounded-2xl flex items-center justify-between shadow-md transition-all"
        >
          <span>{submitting ? 'Placing order...' : 'Place Order'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}