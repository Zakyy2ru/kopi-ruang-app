'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Coffee,
  ArrowRight,
  Lock,
  Clock,
  MapPin,
  Sparkles,
  Users,
  CheckCircle2,
  RefreshCw,
  Tv,
  UtensilsCrossed,
  X,
  Flame,
  Snowflake,
  SlidersHorizontal,
} from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

interface TableItem {
  id: number;
  number: string;
  label: string;
  qrToken: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'WAITING_PAYMENT';
  orders?: Array<{
    id: number;
    customerName: string;
    status: string;
  }>;
}

interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: string;
  imageUrl: string | null;
  stock: number;
  isAvailable: boolean;
  isBestseller: boolean;
  hasModifiers: boolean;
  hasHotOption: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  SIGNATURE_COFFEE: 'Signature Coffee',
  NON_COFFEE: 'Non-Coffee',
  MAIN_COURSE: 'Main Course',
  PASTRY: 'Pastry & Bites',
};

export default function HomeLandingPage() {
  const router = useRouter();

  const [tables, setTables] = useState<TableItem[]>([]);
  const [bestsellers, setBestsellers] = useState<MenuItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [selectedMenuModal, setSelectedMenuModal] = useState<MenuItem | null>(null);
  const [loadingTables, setLoadingTables] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [tableError, setTableError] = useState<string>('');

  const isTableOccupied = (table: TableItem) =>
    table.status !== 'AVAILABLE' || (table.orders && table.orders.length > 0);

  const fetchTablesAndMenus = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const [tablesRes, menusRes] = await Promise.all([
        fetch('/api/tables', { cache: 'no-store' }),
        fetch('/api/menus', { cache: 'no-store' }),
      ]);

      if (tablesRes.ok) {
        const tablesData: TableItem[] = await tablesRes.json();
        setTables(tablesData);

        setSelectedTable((prevSelected) => {
          if (!prevSelected) return '';
          const current = tablesData.find((t) => t.number === prevSelected);
          if (!current || isTableOccupied(current)) {
            setTableError(
              `Meja ${prevSelected} baru saja ditempati pelanggan lain. Silakan pilih meja lain.`
            );
            return '';
          }
          return prevSelected;
        });
      }

      if (menusRes.ok) {
        const menusData: MenuItem[] = await menusRes.json();
        const featured = menusData
          .filter((m) => m.isBestseller && m.isAvailable)
          .slice(0, 4);
        setBestsellers(featured);
      }
    } catch (error) {
      console.error('Gagal memuat data homepage:', error);
    } finally {
      setLoadingTables(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTablesAndMenus();

    const interval = setInterval(() => {
      fetchTablesAndMenus(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchTablesAndMenus]);

  // Tutup modal detail menu saat menekan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMenuModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectTable = (table: TableItem) => {
    if (isTableOccupied(table)) return;
    setTableError('');
    setSelectedTable((prev) => (prev === table.number ? '' : table.number));
  };

  const handleStartOrder = async () => {
    if (!selectedTable || submitting) return;
    setSubmitting(true);
    setTableError('');

    try {
      const res = await fetch('/api/tables', { cache: 'no-store' });
      if (res.ok) {
        const latestTables: TableItem[] = await res.json();
        setTables(latestTables);
        const target = latestTables.find((t) => t.number === selectedTable);

        if (!target || isTableOccupied(target)) {
          setSelectedTable('');
          setTableError(
            `Maaf, Table ${selectedTable} baru saja ditempati pelanggan lain. Silakan pilih meja yang masih tersedia.`
          );
          setSubmitting(false);
          return;
        }

        router.push(
          `/menu?table=${target.number}&token=${encodeURIComponent(target.qrToken)}`
        );
        return;
      }

      router.push(`/menu?table=${selectedTable}`);
    } catch {
      router.push(`/menu?table=${selectedTable}`);
    } finally {
      setSubmitting(false);
    }
  };

  const availableCount = tables.filter((t) => !isTableOccupied(t)).length;

  const scrollToTableSection = () => {
    const el = document.getElementById('table-selector');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOrderFromMenuModal = () => {
    setSelectedMenuModal(null);
    if (selectedTable) {
      handleStartOrder();
    } else {
      scrollToTableSection();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E1E1E] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-neutral-200/70">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2D5A4C] text-white flex items-center justify-center shadow-xs">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-[#1E1E1E] block leading-none">
                Kopi &amp; Ruang
              </span>
              <span className="text-[10px] text-neutral-500 font-medium">
                Coffee &amp; Eatery
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push('/queue')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-[#2D5A4C] bg-white border border-neutral-200/80 px-3 py-2 rounded-xl transition-colors"
            >
              <Tv className="w-3.5 h-3.5 text-[#2D5A4C]" />
              <span className="hidden sm:inline">Live Queue</span>
            </button>

            <button
              type="button"
              onClick={() => router.push('/pos')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-[#2D5A4C] bg-white border border-neutral-200/80 px-3 py-2 rounded-xl transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Cashier POS</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-5 pt-10 pb-8 md:pt-14 md:pb-12">
          <div className="bg-white rounded-3xl border border-neutral-200/80 p-7 md:p-10 shadow-xs relative overflow-hidden">
            <div className="max-w-2xl space-y-5 relative z-10">
              <div className="inline-flex items-center gap-2 bg-[#F3EFEA] text-[#2D5A4C] px-3.5 py-1.5 rounded-full text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Self-Order dari Meja • Tanpa Antre Kasir</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#1E1E1E] leading-[1.15]">
                A good cup. <br className="hidden sm:inline" />
                <span className="text-[#2D5A4C]">A little pause.</span>
              </h1>

              <p className="text-sm sm:text-base text-neutral-500 leading-relaxed max-w-xl">
                Nikmati seduhan kopi pilihan, minuman segar, dan hidangan hangat di ruang yang nyaman. Pilih meja yang masih kosong di bawah untuk mulai memesan langsung dari perangkat Anda.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToTableSection}
                  className="bg-[#2D5A4C] hover:bg-[#23473C] text-white font-semibold text-xs sm:text-sm py-3.5 px-6 rounded-2xl inline-flex items-center gap-2 transition-colors shadow-xs"
                >
                  <span>Pilih Meja &amp; Pesan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="inline-flex items-center gap-2 bg-[#FAF8F5] border border-neutral-200/80 px-4 py-3 rounded-2xl text-xs font-medium text-neutral-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    {loadingTables
                      ? 'Memuat status meja...'
                      : `${availableCount} dari ${tables.length} Meja Tersedia`}
                  </span>
                </div>
              </div>

              {/* Info Bar Kafe */}
              <div className="pt-4 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-neutral-500">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#2D5A4C] shrink-0" />
                  <span>Buka Setiap Hari • 08.00 – 22.00</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#2D5A4C] shrink-0" />
                  <span>Ruang Utama &amp; Teras Taman</span>
                </div>
                <div className="flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 text-[#2D5A4C] shrink-0" />
                  <span>QRIS &amp; Pembayaran Kasir</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Smart Table Selector */}
        <section id="table-selector" className="max-w-5xl mx-auto px-5 pb-12">
          <div className="bg-white rounded-3xl border border-neutral-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-5">
              <div>
                <h2 className="text-xl font-bold text-[#1E1E1E]">
                  Pilih Meja Anda Terlebih Dahulu
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Ketuk salah satu meja yang <strong className="text-[#2D5A4C]">Tersedia</strong>. Meja yang sedang ditempati pelanggan lain tidak dapat dipilih.
                </p>
              </div>

              <div className="flex items-center gap-4 text-[11px] font-medium">
                <div className="flex items-center gap-1.5 text-neutral-600">
                  <span className="w-3 h-3 rounded-md bg-[#FAF8F5] border border-neutral-300" />
                  <span>Tersedia</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#2D5A4C]">
                  <span className="w-3 h-3 rounded-md bg-[#2D5A4C]" />
                  <span>Dipilih</span>
                </div>
                <div className="flex items-center gap-1.5 text-neutral-400">
                  <span className="w-3 h-3 rounded-md bg-neutral-100 border border-neutral-200" />
                  <span>Terisi</span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchTablesAndMenus(true)}
                  title="Perbarui status meja"
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-500 hover:text-[#2D5A4C] hover:border-[#2D5A4C] transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  />
                </button>
              </div>
            </div>

            {tableError && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs px-4 py-3 rounded-2xl">
                {tableError}
              </div>
            )}

            {/* Grid Pilihan Meja */}
            {loadingTables ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-2xl bg-neutral-100 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {tables.map((table) => {
                  const occupied = isTableOccupied(table);
                  const isSelected = selectedTable === table.number;

                  return (
                    <button
                      key={table.id}
                      type="button"
                      disabled={occupied}
                      onClick={() => handleSelectTable(table)}
                      className={`relative p-4 rounded-2xl border text-left transition-all flex flex-col justify-between min-h-[96px] ${
                        occupied
                          ? 'bg-neutral-100/80 border-neutral-200/80 text-neutral-400 cursor-not-allowed opacity-75'
                          : isSelected
                          ? 'bg-[#2D5A4C] border-[#2D5A4C] text-white shadow-sm scale-[1.01]'
                          : 'bg-[#FAF8F5] hover:bg-white border-neutral-200/90 hover:border-[#2D5A4C] text-[#1E1E1E] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-xs font-bold tracking-tight ${
                            isSelected ? 'text-white' : ''
                          }`}
                        >
                          {table.label || `Table ${table.number}`}
                        </span>

                        {occupied ? (
                          <Users className="w-3.5 h-3.5 text-neutral-400" />
                        ) : isSelected ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        )}
                      </div>

                      <div className="mt-3">
                        {occupied ? (
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider bg-neutral-200/80 text-neutral-500 px-2 py-0.5 rounded-md">
                            Terisi
                          </span>
                        ) : isSelected ? (
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider bg-white/15 text-white px-2 py-0.5 rounded-md">
                            Meja Anda
                          </span>
                        ) : (
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-[#2D5A4C]">
                            Tersedia
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Action Bar Konfirmasi Pilihan Meja */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-t border-neutral-100">
              <div className="text-xs text-neutral-500">
                {selectedTable ? (
                  <span>
                    Anda memilih{' '}
                    <strong className="text-[#1E1E1E]">
                      Table {selectedTable}
                    </strong>
                    . Klik tombol di samping untuk membuka katalog menu.
                  </span>
                ) : (
                  <span>
                    Belum ada meja dipilih — silakan pilih meja yang kosong di atas.
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={!selectedTable || submitting}
                onClick={handleStartOrder}
                className={`px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  selectedTable && !submitting
                    ? 'bg-[#2D5A4C] hover:bg-[#23473C] text-white shadow-xs cursor-pointer'
                    : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                }`}
              >
                <span>
                  {submitting
                    ? 'Memeriksa Meja...'
                    : selectedTable
                    ? `Lihat Menu — Table ${selectedTable}`
                    : 'Pilih Meja Terlebih Dahulu'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Preview Menu Bestseller */}
        {bestsellers.length > 0 && (
          <section className="max-w-5xl mx-auto px-5 pb-14">
            <div className="flex items-end justify-between mb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2D5A4C]">
                  Customer Favorites
                </p>
                <h2 className="text-xl font-bold text-[#1E1E1E] mt-0.5">
                  Menu Andalan Kami
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Klik menu untuk melihat detail rasa dan penyajiannya.
                </p>
              </div>
              <button
                type="button"
                onClick={scrollToTableSection}
                className="text-xs font-semibold text-[#2D5A4C] hover:underline"
              >
                Pesan sekarang →
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {bestsellers.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedMenuModal(item)}
                  className="group bg-white rounded-2xl border border-neutral-200/80 p-3.5 hover:border-[#2D5A4C]/60 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-xl bg-[#F3EFEA] overflow-hidden mb-3">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-400">
                          <Coffee className="w-8 h-8" />
                        </div>
                      )}
                      <span className="absolute top-2 left-2 bg-[#B85D3B] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        Bestseller
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#1E1E1E] group-hover:text-[#2D5A4C] transition-colors line-clamp-1">
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="text-[11px] text-neutral-500 line-clamp-2 mt-1">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 pt-2 border-t border-neutral-100 flex items-center justify-between">
                    <p className="text-xs font-bold text-[#2D5A4C]">
                      {formatRupiah(item.price)}
                    </p>
                    <span className="text-[10px] font-medium text-neutral-400 group-hover:text-[#2D5A4C] transition-colors">
                      Detail →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Modal Detail Menu Andalan */}
      {selectedMenuModal && (
        <div
          onClick={() => setSelectedMenuModal(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden border border-neutral-200/80 shadow-xl"
          >
            {/* Gambar Header Modal */}
            <div className="relative h-60 w-full bg-[#F3EFEA]">
              {selectedMenuModal.imageUrl ? (
                <img
                  src={selectedMenuModal.imageUrl}
                  alt={selectedMenuModal.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                  <Coffee className="w-12 h-12" />
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedMenuModal(null)}
                aria-label="Tutup detail menu"
                className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#1E1E1E] flex items-center justify-center shadow-sm transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-3 left-4 flex items-center gap-2">
                <span className="bg-[#B85D3B] text-white text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-xs">
                  Bestseller
                </span>
                <span className="bg-white/90 backdrop-blur-xs text-[#1E1E1E] text-[10px] font-semibold px-2.5 py-1 rounded-full">
                  {CATEGORY_LABELS[selectedMenuModal.category] ||
                    selectedMenuModal.category}
                </span>
              </div>
            </div>

            {/* Isi Detail Menu */}
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-[#1E1E1E]">
                    {selectedMenuModal.name}
                  </h3>
                  <p className="text-base font-bold text-[#2D5A4C] mt-0.5">
                    {formatRupiah(selectedMenuModal.price)}
                  </p>
                </div>
                <span className="text-[11px] font-medium bg-[#FAF8F5] border border-neutral-200 text-neutral-600 px-2.5 py-1 rounded-lg shrink-0">
                  Tersedia ({selectedMenuModal.stock})
                </span>
              </div>

              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {selectedMenuModal.description ||
                  'Racikan khas Kopi & Ruang yang dibuat segar sesuai pesanan Anda.'}
              </p>

              {/* Info Opsi Penyajian */}
              <div className="flex flex-wrap gap-2 pt-1">
                {selectedMenuModal.hasModifiers && (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-[#FAF8F5] border border-neutral-200/80 text-neutral-600 px-2.5 py-1 rounded-lg">
                      <Snowflake className="w-3.5 h-3.5 text-sky-600" />
                      <span>Tersedia Dingin (Ice)</span>
                    </span>
                    {selectedMenuModal.hasHotOption && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-[#FAF8F5] border border-neutral-200/80 text-neutral-600 px-2.5 py-1 rounded-lg">
                        <Flame className="w-3.5 h-3.5 text-amber-600" />
                        <span>Tersedia Panas (Hot)</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-[#FAF8F5] border border-neutral-200/80 text-neutral-600 px-2.5 py-1 rounded-lg">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#2D5A4C]" />
                      <span>Atur Takaran Gula &amp; Es</span>
                    </span>
                  </>
                )}
              </div>

              {/* Tombol Aksi */}
              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedMenuModal(null)}
                  className="px-4 py-3 rounded-2xl border border-neutral-200 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handleOrderFromMenuModal}
                  className="flex-1 bg-[#2D5A4C] hover:bg-[#23473C] text-white text-xs sm:text-sm font-semibold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <span>
                    {selectedTable
                      ? `Pesan di Table ${selectedTable}`
                      : 'Pilih Meja untuk Memesan'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-neutral-200/70 bg-white py-6">
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
          <p>© 2026 Kopi &amp; Ruang. Crafted for a calm coffee break.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.push('/queue')}
              className="hover:text-[#2D5A4C] transition-colors"
            >
              Live Queue
            </button>
            <button
              type="button"
              onClick={() => router.push('/pos')}
              className="hover:text-[#2D5A4C] transition-colors"
            >
              Staff &amp; Cashier POS
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}