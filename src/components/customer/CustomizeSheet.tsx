'use client';

import { useEffect, useState } from 'react';
import { X, Minus, Plus, Flame, Snowflake } from 'lucide-react';
import { MenuItem } from '@/types';
import { formatRupiah } from '@/lib/formatters';

interface CustomizeSheetProps {
  item: MenuItem | null;
  onClose: () => void;
  onConfirm: (options: {
    quantity: number;
    sugarLevel?: string;
    iceLevel?: string;
    itemNote?: string;
  }) => void;
}

const SUGAR_OPTIONS = ['Normal Sugar', 'Less Sugar', 'No Sugar'];
const ICE_OPTIONS = ['Normal Ice', 'Less Ice', 'No Ice'];

export function CustomizeSheet({ item, onClose, onConfirm }: CustomizeSheetProps) {
  const [serveTemp, setServeTemp] = useState<'ICE' | 'HOT'>('ICE');
  const [sugarLevel, setSugarLevel] = useState('Normal Sugar');
  const [iceLevel, setIceLevel] = useState('Normal Ice');
  const [itemNote, setItemNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (item) {
      setServeTemp('ICE');
      setSugarLevel('Normal Sugar');
      setIceLevel('Normal Ice');
      setItemNote('');
      setQuantity(1);
    }
  }, [item]);

  if (!item) return null;

  const totalPrice = item.price * quantity;

  const handleSave = () => {
    const finalIceLevel = serveTemp === 'HOT' ? 'Hot' : iceLevel;
    onConfirm({
      quantity,
      ...(item.hasModifiers ? { sugarLevel, iceLevel: finalIceLevel } : {}),
      itemNote,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end justify-center">
      <div className="w-full max-w-md bg-white rounded-t-3xl p-5 space-y-5 shadow-xl animate-in slide-in-from-bottom duration-200 max-h-[90vh] overflow-y-auto">
        {/* Handle bar */}
        <div className="w-10 h-1 bg-neutral-200 rounded-full mx-auto" />

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1E1E1E]">Make it your own</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF8F5] text-neutral-500 hover:text-[#1E1E1E] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Product Summary */}
        <div className="flex gap-3.5 pb-4 border-b border-neutral-100">
          <img
            src={item.imageUrl || ''}
            alt={item.name}
            className="w-20 h-20 rounded-2xl object-cover bg-neutral-100 shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';
            }}
          />
          <div className="space-y-1">
            <h3 className="font-bold text-base text-[#1E1E1E]">{item.name}</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              {item.description}
            </p>
            <p className="text-sm font-bold text-[#2D5A4C] pt-0.5">
              {formatRupiah(item.price)}
            </p>
          </div>
        </div>

        {/* Modifiers (Hot/Ice, Sugar & Ice Level) */}
        {item.hasModifiers && (
          <>
            {item.hasHotOption && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1E1E1E]">Serving</span>
                  <span className="text-[11px] text-neutral-400">Hot or Ice</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setServeTemp('ICE')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      serveTemp === 'ICE'
                        ? 'bg-[#2D5A4C]/10 border-[#2D5A4C] text-[#2D5A4C]'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <Snowflake className="w-3.5 h-3.5" />
                    <span>Ice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServeTemp('HOT')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      serveTemp === 'HOT'
                        ? 'bg-orange-50 border-orange-500 text-orange-700'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Hot</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#1E1E1E]">Sugar level</span>
                <span className="text-[11px] text-neutral-400">Choose one</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SUGAR_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSugarLevel(opt)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition-all ${
                      sugarLevel === opt
                        ? 'bg-[#2D5A4C]/10 border-[#2D5A4C] text-[#2D5A4C] font-semibold'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {serveTemp === 'ICE' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1E1E1E]">Ice level</span>
                  <span className="text-[11px] text-neutral-400">Choose one</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {ICE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIceLevel(opt)}
                      className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition-all ${
                        iceLevel === opt
                          ? 'bg-[#2D5A4C]/10 border-[#2D5A4C] text-[#2D5A4C] font-semibold'
                          : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Notes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E1E1E]">A little note?</span>
            <span className="text-[11px] text-neutral-400">Optional</span>
          </div>
          <textarea
            rows={2}
            value={itemNote}
            onChange={(e) => setItemNote(e.target.value)}
            placeholder="Anything else we should know?"
            className="w-full rounded-xl bg-[#FAF8F5] border border-neutral-200/80 px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#2D5A4C]"
          />
        </div>

        {/* Quantity & Submit */}
        <div className="pt-2 border-t border-neutral-100 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E1E1E]">Quantity</span>
            <div className="flex items-center gap-3 bg-[#FAF8F5] px-3 py-1.5 rounded-xl border border-neutral-200/70">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-6 h-6 flex items-center justify-center text-neutral-600 hover:text-[#1E1E1E]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-bold w-5 text-center">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(item.stock, q + 1))}
                className="w-6 h-6 flex items-center justify-center text-[#2D5A4C]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full bg-[#2D5A4C] hover:bg-[#23473C] text-white font-semibold text-sm py-3.5 px-5 rounded-2xl flex items-center justify-between transition-colors shadow-sm"
          >
            <span>Save to your order</span>
            <span>{formatRupiah(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}