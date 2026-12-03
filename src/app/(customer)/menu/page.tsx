'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Sparkles } from 'lucide-react';
import { MenuItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import { MenuCard } from '@/components/customer/MenuCard';
import { CustomizeSheet } from '@/components/customer/CustomizeSheet';
import { FloatingCartBar } from '@/components/customer/FloatingCartBar';
import { CafeMusicPlayer } from '@/components/customer/CafeMusicPlayer';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const CATEGORIES = [
  { key: 'ALL', label: 'All' },
  { key: 'SIGNATURE_COFFEE', label: 'Signature Coffee' },
  { key: 'NON_COFFEE', label: 'Non-Coffee' },
  { key: 'MAIN_COURSE', label: 'Main Course' },
  { key: 'PASTRY', label: 'Pastry' },
];

function MenuContent() {
  const searchParams = useSearchParams();
  const tableParam = searchParams.get('table') || '04';

  const setTableNumber = useCartStore((s) => s.setTableNumber);
  const tableNumber = useCartStore((s) => s.tableNumber);
  const addItem = useCartStore((s) => s.addItem);

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);

  useEffect(() => {
    if (tableParam) setTableNumber(tableParam);
  }, [tableParam, setTableNumber]);

  useEffect(() => {
    async function fetchMenus() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
        if (searchQuery.trim()) params.set('search', searchQuery.trim());

        const res = await fetch(`/api/menus?${params.toString()}`);
        const data = await res.json();
        setMenus(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchMenus();
  }, [selectedCategory, searchQuery]);

  return (
    <div className="flex-1 flex flex-col justify-between">
      <div className="p-5 space-y-5">
        {/* Tombol Kembali ke Pilihan Meja */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#2D5A4C] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ganti Meja / Halaman Utama</span>
          </Link>
        </div>

        {/* Header Brand, Music Player & Table Badge */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-[#1E1E1E] tracking-tight">
              Kopi &amp; Ruang
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              A good cup. A little pause.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CafeMusicPlayer />
            <span className="inline-flex items-center gap-1.5 bg-[#2D5A4C]/10 text-[#2D5A4C] text-xs font-semibold px-3 py-1.5 rounded-xl">
              <Sparkles className="w-3.5 h-3.5" /> Table {tableNumber}
            </span>
          </div>
        </div>
        

        {/* Welcome Banner */}
        <div className="bg-[#C86D51]/10 border-l-4 border-[#C86D51] rounded-r-2xl p-4">
          <h2 className="text-sm font-bold text-[#1E1E1E]">
            Your table. Your little escape.
          </h2>
          <p className="text-xs text-neutral-600 mt-0.5">
            Order something lovely. We&apos;ll bring it to you.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="What are you craving?"
            className="w-full bg-white border border-neutral-200/80 rounded-2xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-[#2D5A4C]"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.key
                  ? 'bg-[#2D5A4C] text-white font-semibold'
                  : 'bg-white text-neutral-600 border border-neutral-200/80 hover:border-neutral-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-[#1E1E1E]">
              Find your favorite
            </h2>
            <p className="text-[11px] text-neutral-500">
              Made fresh, served with care.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-52 rounded-2xl bg-white/70 animate-pulse border border-neutral-200/50"
                />
              ))}
            </div>
          ) : menus.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-xs text-neutral-500">
              Menu tidak ditemukan. Coba kata kunci atau kategori lain.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {menus.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  onSelect={(menu) => setSelectedMenu(menu)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet Customization */}
      <CustomizeSheet
        item={selectedMenu}
        onClose={() => setSelectedMenu(null)}
        onConfirm={(opts) => {
          if (selectedMenu) addItem(selectedMenu, opts);
        }}
      />

      {/* Sticky Bottom Cart Bar */}
      <FloatingCartBar />
    </div>
  );
}

export default function CustomerMenuPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-xs text-neutral-500">Memuat menu...</div>}>
      <MenuContent />
    </Suspense>
  );
}