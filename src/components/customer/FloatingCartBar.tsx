'use client';

import Link from 'next/link';
import { useCartStore } from '@/store/useCartStore';
import { formatRupiah } from '@/lib/formatters';

export function FloatingCartBar() {
  const items = useCartStore((s) => s.items);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalWithTax = subtotal + Math.round(subtotal * 0.1);

  if (totalItems === 0) return null;

  return (
    <div className="sticky bottom-0 z-30 p-4 bg-gradient-to-t from-[#FAF8F5] via-[#FAF8F5] to-transparent">
      <Link
        href="/checkout"
        className="w-full bg-[#2D5A4C] hover:bg-[#23473C] text-white rounded-2xl px-4 py-3.5 flex items-center justify-between shadow-lg transition-all active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center text-xs font-bold">
            {totalItems}
          </span>
          <span className="text-sm font-semibold">View your order</span>
        </div>
        <span className="text-sm font-bold">{formatRupiah(totalWithTax)}</span>
      </Link>
      <p className="text-[10px] text-center text-neutral-400 mt-1.5">
        Total includes 10% PB1 tax
      </p>
    </div>
  );
}