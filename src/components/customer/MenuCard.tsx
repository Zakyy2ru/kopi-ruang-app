'use client';

import { Plus } from 'lucide-react';
import { MenuItem } from '@/types';
import { formatRupiah } from '@/lib/formatters';

interface MenuCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export function MenuCard({ item, onSelect }: MenuCardProps) {
  const isSoldOut = !item.isAvailable || item.stock <= 0;

  return (
    <div
      onClick={() => !isSoldOut && onSelect(item)}
      className={`bg-white rounded-2xl p-3 border border-neutral-200/70 shadow-xs flex flex-col justify-between transition-all ${
        isSoldOut
          ? 'opacity-60 cursor-not-allowed'
          : 'cursor-pointer hover:border-[#2D5A4C]/50 active:scale-[0.98]'
      }`}
    >
      <div>
        <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-neutral-100 mb-2.5">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';
              }}
            />
          ) : null}

          {isSoldOut ? (
            <span className="absolute top-2 left-2 bg-neutral-900/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
              Habis
            </span>
          ) : item.isBestseller ? (
            <span className="absolute top-2 left-2 bg-[#C86D51] text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
              Bestseller
            </span>
          ) : null}
        </div>

        <h3 className="text-sm font-bold text-[#1E1E1E] line-clamp-1">
          {item.name}
        </h3>
        <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
          {item.description || 'Made fresh, served with care.'}
        </p>
      </div>

      <div className="flex items-center justify-between mt-3 pt-1">
        <span className="text-sm font-bold text-[#2D5A4C]">
          {formatRupiah(item.price)}
        </span>
        <button
          type="button"
          disabled={isSoldOut}
          onClick={(e) => {
            e.stopPropagation();
            if (!isSoldOut) onSelect(item);
          }}
          className="w-8 h-8 rounded-xl bg-[#2D5A4C]/10 text-[#2D5A4C] hover:bg-[#2D5A4C] hover:text-white disabled:opacity-40 flex items-center justify-center transition-colors"
          aria-label={`Tambah ${item.name}`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}