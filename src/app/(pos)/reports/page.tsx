'use client';

import { useEffect, useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Receipt,
  QrCode,
  Banknote,
  CreditCard,
  Calendar,
  Award,
} from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

type DateRangeKey = 'today' | '7d' | 'month' | 'all';

interface ReportResponse {
  range: DateRangeKey;
  summary: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
  };
  paymentMethods: {
    qris: { count: number; total: number };
    cash: { count: number; total: number };
    card: { count: number; total: number };
  };
  topMenus: {
    name: string;
    category: string;
    qty: number;
    revenue: number;
  }[];
  transactions: {
    id: number;
    orderCode: string;
    customerName: string;
    tableLabel: string;
    orderSource: string;
    paymentMethod: string;
    totalAmount: number;
    createdAt: string;
    itemCount: number;
  }[];
}

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari Terakhir' },
  { key: 'month', label: 'Bulan Ini' },
  { key: 'all', label: 'Semua Waktu' },
];

export default function SalesReportsPage() {
  const [selectedRange, setSelectedRange] = useState<DateRangeKey>('today');
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    fetch(`/api/reports?range=${selectedRange}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && !data.error) {
          setReport(data);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedRange]);

  const totalRev = report?.summary.totalRevenue || 0;

  const paymentBreakdown = [
    {
      key: 'qris',
      label: 'QRIS Digital',
      icon: QrCode,
      color: 'bg-[#2D5A4C]',
      badgeBg: 'bg-[#2D5A4C]/10 text-[#2D5A4C]',
      count: report?.paymentMethods.qris.count || 0,
      total: report?.paymentMethods.qris.total || 0,
    },
    {
      key: 'cash',
      label: 'Cash (Tunai)',
      icon: Banknote,
      color: 'bg-emerald-600',
      badgeBg: 'bg-emerald-50 text-emerald-700',
      count: report?.paymentMethods.cash.count || 0,
      total: report?.paymentMethods.cash.total || 0,
    },
    {
      key: 'card',
      label: 'Debit / Card',
      icon: CreditCard,
      color: 'bg-[#C86D51]',
      badgeBg: 'bg-[#C86D51]/10 text-[#C86D51]',
      count: report?.paymentMethods.card.count || 0,
      total: report?.paymentMethods.card.total || 0,
    },
  ];

  const formatMethodLabel = (method: string) => {
    if (method === 'QRIS') return 'QRIS';
    if (method === 'CASHIER_CASH') return 'Cash';
    if (method === 'CASHIER_CARD') return 'Debit / Card';
    return method;
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header & Filter Rentang Tanggal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E1E1E]">Sales Reports</h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Ringkasan pendapatan, metode pembayaran, dan performa menu Kopi &amp; Ruang
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <Calendar className="w-3.5 h-3.5 text-neutral-400 ml-2 mr-1" />
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedRange(opt.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedRange === opt.key
                  ? 'bg-[#2D5A4C] text-white shadow-2xs'
                  : 'text-neutral-600 hover:bg-[#FAF8F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Kartu Statistik Utama */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-500">Total Pendapatan</p>
            <p className="text-2xl font-extrabold text-[#1E1E1E] mt-1">
              {loading ? '...' : formatRupiah(report?.summary.totalRevenue || 0)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#2D5A4C]/10 text-[#2D5A4C] flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-500">Transaksi Lunas</p>
            <p className="text-2xl font-extrabold text-[#1E1E1E] mt-1">
              {loading ? '...' : `${report?.summary.totalOrders || 0} Order`}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-500">Rata-rata Per Order</p>
            <p className="text-2xl font-extrabold text-[#1E1E1E] mt-1">
              {loading ? '...' : formatRupiah(report?.summary.averageOrderValue || 0)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#C86D51]/10 text-[#C86D51] flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Ringkasan Metode Pembayaran (QRIS vs Cash vs Card) & Top Menu */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Kolom Kiri (3 bagian): Ringkasan Metode Pembayaran */}
        <div className="lg:col-span-3 bg-white rounded-3xl p-6 border border-neutral-200/80 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#1E1E1E]">
              Ringkasan Metode Pembayaran
            </h2>
            <p className="text-xs text-neutral-500">
              Perbandingan nominal &amp; jumlah transaksi QRIS, Cash, dan Debit/Card
            </p>
          </div>

          <div className="space-y-4">
            {paymentBreakdown.map((item) => {
              const Icon = item.icon;
              const pct = totalRev > 0 ? Math.round((item.total / totalRev) * 100) : 0;

              return (
                <div
                  key={item.key}
                  className="bg-[#FAF8F5] rounded-2xl p-4 border border-neutral-200/60 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.badgeBg}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1E1E1E]">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {item.count} transaksi ({pct}%)
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-[#1E1E1E]">
                      {formatRupiah(item.total)}
                    </span>
                  </div>

                  {/* Progress Bar Proporsi */}
                  <div className="w-full h-2 bg-neutral-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan (2 bagian): Produk Terlaris */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-neutral-200/80 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#C86D51]" />
            <h2 className="text-base font-bold text-[#1E1E1E]">Menu Terlaris</h2>
          </div>

          {!report || report.topMenus.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-400">
              Belum ada data penjualan pada rentang waktu ini.
            </div>
          ) : (
            <div className="space-y-3">
              {report.topMenus.map((menu, idx) => (
                <div
                  key={menu.name}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5] border border-neutral-200/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-white border border-neutral-200 text-[11px] font-bold flex items-center justify-center text-[#2D5A4C] shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E1E1E] truncate">
                        {menu.name}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {menu.qty} terjual
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#1E1E1E] shrink-0">
                    {formatRupiah(menu.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabel Riwayat Transaksi Terfilter */}
      <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1E1E1E]">
            Riwayat Transaksi ({report?.transactions.length || 0})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-neutral-500 border-b border-neutral-200/70">
                <th className="py-3 px-5">Order Code</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Pelanggan &amp; Meja</th>
                <th className="py-3 px-4">Metode</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs">
              {!report || report.transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-neutral-400">
                    Tidak ada transaksi pada periode yang dipilih.
                  </td>
                </tr>
              ) : (
                report.transactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="py-3.5 px-5 font-mono font-bold text-[#1E1E1E]">
                      {trx.orderCode}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-500">
                      {new Date(trx.createdAt).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#1E1E1E]">
                        {trx.customerName}
                      </span>{' '}
                      <span className="text-neutral-400">· {trx.tableLabel}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#2D5A4C]/10 text-[#2D5A4C]">
                        {formatMethodLabel(trx.paymentMethod)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-600">
                      {trx.itemCount} item
                    </td>
                    <td className="py-3.5 px-5 text-right font-bold text-[#1E1E1E]">
                      {formatRupiah(trx.totalAmount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}