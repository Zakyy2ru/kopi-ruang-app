'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Coffee, QrCode, ArrowRight, Lock } from 'lucide-react';

export default function HomeLandingPage() {
  const router = useRouter();
  const [selectedTable, setSelectedTable] = useState('04');

  const handleStartOrder = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/menu?table=${selectedTable}`);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E1E1E] flex flex-col justify-between p-6">
      <div />

      {/* Kartu Utama Pelanggan (Simulasi Scan QR Meja) */}
      <div className="w-full max-w-sm mx-auto bg-white rounded-3xl p-7 border border-neutral-200/80 shadow-xs text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-[#2D5A4C] text-white flex items-center justify-center mx-auto shadow-xs">
          <Coffee className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E]">
            Kopi &amp; Ruang
          </h1>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Selamat datang! Scan QR Code di meja Anda atau pilih nomor meja di bawah untuk mulai memesan.
          </p>
        </div>

        <form onSubmit={handleStartOrder} className="space-y-3 text-left">
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 mb-1.5">
              Pilih Nomor Meja Anda
            </label>
            <div className="relative">
              <QrCode className="w-4 h-4 text-[#2D5A4C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                value={selectedTable}
                onChange={(e) => setSelectedTable(e.target.value)}
                className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-2xl pl-10 pr-4 py-3 text-xs font-bold text-[#1E1E1E] focus:outline-none focus:border-[#2D5A4C]"
              >
                {Array.from({ length: 10 }, (_, i) =>
                  String(i + 1).padStart(2, '0')
                ).map((num) => (
                  <option key={num} value={num}>
                    Table {num}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[#2D5A4C] hover:bg-[#23473C] text-white font-semibold text-xs py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <span>Lihat Menu &amp; Pesan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Akses Kasir terpisah & halus di bagian bawah */}
      <footer className="text-center pt-6">
        <button
          type="button"
          onClick={() => router.push('/pos')}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-400 hover:text-[#2D5A4C] transition-colors px-3 py-1.5 rounded-full hover:bg-white"
        >
          <Lock className="w-3 h-3" />
          <span>Staff &amp; Cashier POS</span>
        </button>
      </footer>
    </div>
  );
}