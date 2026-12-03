'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  QrCode,
  Hash,
  CheckCircle2,
  Clock,
  RotateCcw,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

interface DiningTableItem {
  id: number;
  number: string;
  label: string;
  qrToken: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'WAITING_PAYMENT';
  orders?: {
    id: number;
    orderCode: string;
    customerName: string;
    totalAmount: number;
    status: string;
    paymentStatus: string;
  }[];
}

export default function TablesManagementPage() {
  const [tables, setTables] = useState<DiningTableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [resettingId, setResettingId] = useState<number | null>(null);

  const fetchTables = async () => {
    try {
      const res = await fetch('/api/tables', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data)) {
        setTables(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const handleResetTable = async (table: DiningTableItem) => {
    if (resettingId) return;
    setResettingId(table.id);
    try {
      const res = await fetch('/api/tables', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: table.id,
          status: 'AVAILABLE',
        }),
      });

      if (res.ok) {
        await fetchTables();
      }
    } finally {
      setResettingId(null);
    }
  };

  const availableCount = tables.filter((t) => t.status === 'AVAILABLE').length;
  const occupiedCount = tables.filter((t) => t.status !== 'AVAILABLE').length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header & Ringkasan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E1E1E]">
            Tables &amp; QR Management
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Pantau okupansi meja dan kosongkan status meja setelah pelanggan selesai
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-neutral-200/80 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {availableCount} Kosong
            </span>
            <span className="text-neutral-300">|</span>
            <span className="flex items-center gap-1.5 font-semibold text-[#C86D51]">
              <span className="w-2 h-2 rounded-full bg-[#C86D51]" />
              {occupiedCount} Terisi
            </span>
          </div>

          <button
            type="button"
            onClick={fetchTables}
            className="p-2.5 rounded-2xl bg-white border border-neutral-200/80 text-neutral-600 hover:text-[#1E1E1E] transition-colors"
            title="Refresh status meja"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid Kartu Meja */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 rounded-3xl bg-white border border-neutral-200/60 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tables.map((table) => {
            const isOccupied = table.status !== 'AVAILABLE';
            const activeOrder = table.orders?.[0];
            const isResetting = resettingId === table.id;

            return (
              <div
                key={table.id}
                className={`rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
                  isOccupied
                    ? 'bg-white border-[#C86D51]/40 shadow-xs'
                    : 'bg-white border-neutral-200/80'
                }`}
              >
                {/* Atas: Nomor Meja & Badge Status */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-[#1E1E1E]">
                        {table.label}
                      </h2>
                      <p className="text-[11px] text-neutral-500 flex items-center gap-1 mt-0.5">
                        <Hash className="w-3 h-3" />
                        Meja {table.number}
                      </p>
                    </div>

                    {isOccupied ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#C86D51]/10 text-[#C86D51]">
                        <Clock className="w-3 h-3" />
                        {table.status === 'WAITING_PAYMENT'
                          ? 'Unpaid'
                          : 'Occupied'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        Available
                      </span>
                    )}
                  </div>

                  {/* Info Order Aktif jika meja terisi */}
                  {isOccupied && activeOrder ? (
                    <div className="bg-[#FAF8F5] rounded-2xl p-3 border border-neutral-200/60 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#1E1E1E]">
                          {activeOrder.orderCode}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-neutral-600">
                          {activeOrder.paymentStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 truncate">
                        {activeOrder.customerName} ·{' '}
                        <span className="font-bold text-[#1E1E1E]">
                          {formatRupiah(activeOrder.totalAmount)}
                        </span>
                      </p>
                    </div>
                  ) : isOccupied ? (
                    <div className="bg-[#FAF8F5] rounded-2xl p-3 border border-[#C86D51]/20 text-[11px] text-[#C86D51] text-center font-medium">
                      Meja sedang digunakan
                    </div>
                  ) : (
                    <div className="bg-[#FAF8F5] rounded-2xl p-3 border border-dashed border-neutral-200 text-[11px] text-neutral-400 text-center">
                      Siap menerima tamu baru
                    </div>
                  )}
                </div>

                {/* Bawah: Aksi QR Menu & Reset Meja */}
                <div className="pt-2 border-t border-neutral-100 flex items-center gap-2">
                  <Link
                    href={`/menu?table=${table.number}&token=${table.qrToken}`}
                    target="_blank"
                    className="flex-1 py-2 px-3 rounded-xl bg-[#FAF8F5] hover:bg-neutral-100 border border-neutral-200/80 text-[11px] font-semibold text-[#1E1E1E] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#2D5A4C]" />
                    <span>QR Menu</span>
                    <ExternalLink className="w-3 h-3 text-neutral-400" />
                  </Link>

                  {isOccupied && (
                    <button
                      type="button"
                      disabled={isResetting}
                      onClick={() => handleResetTable(table)}
                      className="py-2 px-3 rounded-xl bg-[#C86D51] hover:bg-[#b55e43] disabled:opacity-50 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      title="Tandai meja kosong kembali"
                    >
                      <RotateCcw
                        className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`}
                      />
                      <span>{isResetting ? '...' : 'Kosongkan'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}