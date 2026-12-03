'use client';

import { useState } from 'react';
import {
  Printer,
  X,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Send,
} from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

export interface ReceiptData {
  orderCode: string;
  customerName: string;
  tableNumber: string;
  paymentMethod: string;
  cashReceived?: number;
  changeAmount?: number;
  createdAt: string;
  items: {
    name: string;
    quantity: number;
    price: number;
    modifiers?: string;
  }[];
  subtotal: number;
  tax: number;
  total: number;
}

interface ReceiptPrintProps {
  receipt: ReceiptData | null;
  onClose: () => void;
}

function formatIndoPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

// Render gambar struk thermal resolusi tinggi ke PNG Blob menggunakan HTML5 Canvas
async function renderReceiptToPngBlob(receipt: ReceiptData): Promise<Blob> {
  const scale = 2; // 2x Retina agar teks tajam saat dibuka di HP
  const width = 380;
  const padX = 24;

  // Hitung tinggi kanvas dinamis sesuai jumlah item, modifier, dan baris tunai/kembalian
  const extraModLines = receipt.items.filter((i) => i.modifiers).length;
  const hasCashDetail = typeof receipt.cashReceived === 'number';
  const height =
    390 +
    receipt.items.length * 42 +
    extraModLines * 16 +
    (hasCashDetail ? 36 : 0);

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung');

  ctx.scale(scale, scale);

  // Latar kertas struk putih hangat
  ctx.fillStyle = '#FFFEFA';
  ctx.fillRect(0, 0, width, height);

  // Border tipis di tepi gambar
  ctx.strokeStyle = '#E5E5E5';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  const drawDashedLine = (yPos: number) => {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#A3A3A3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, yPos);
    ctx.lineTo(width - padX, yPos);
    ctx.stroke();
    ctx.restore();
  };

  const drawRow = (
    left: string,
    right: string,
    yPos: number,
    bold = false,
    fontSize = 11,
    leftColor = '#525252',
    rightColor = '#1E1E1E'
  ) => {
    ctx.font = `${bold ? '700' : '400'} ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    ctx.textAlign = 'left';
    ctx.fillStyle = leftColor;
    ctx.fillText(left, padX, yPos);

    ctx.textAlign = 'right';
    ctx.fillStyle = rightColor;
    ctx.fillText(right, width - padX, yPos);
  };

  let y = 38;

  // Header Toko
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E1E1E';
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText('KOPI & RUANG', width / 2, y);

  y += 18;
  ctx.fillStyle = '#525252';
  ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText('Artisan Coffee & Kitchen', width / 2, y);

  y += 15;
  ctx.fillStyle = '#737373';
  ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText('Jl. Margonda Raya No. 88, Depok', width / 2, y);

  y += 16;
  drawDashedLine(y);

  // Info Transaksi
  const formattedDate = new Date(receipt.createdAt).toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  y += 20;
  drawRow('No. Order', receipt.orderCode, y, true, 11);
  y += 17;
  drawRow('Waktu', formattedDate, y, false, 11);
  y += 17;
  drawRow('Pelanggan', receipt.customerName, y, false, 11);
  y += 17;
  drawRow('Meja / Tipe', receipt.tableNumber, y, false, 11);
  y += 17;
  drawRow('Pembayaran', receipt.paymentMethod, y, true, 11);

  y += 14;
  drawDashedLine(y);

  // Daftar Item
  for (const item of receipt.items) {
    y += 20;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E1E1E';
    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(item.name, padX, y);

    y += 16;
    drawRow(
      `${item.quantity} x ${formatRupiah(item.price)}`,
      formatRupiah(item.price * item.quantity),
      y,
      false,
      11,
      '#525252',
      '#1E1E1E'
    );

    if (item.modifiers) {
      y += 15;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#737373';
      ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(`(${item.modifiers})`, padX, y);
    }
  }

  y += 16;
  drawDashedLine(y);

  // Ringkasan Total
  y += 20;
  drawRow('Subtotal', formatRupiah(receipt.subtotal), y, false, 11);
  y += 17;
  drawRow('PB1 Tax (10%)', formatRupiah(receipt.tax), y, false, 11);

  y += 14;
  drawDashedLine(y);

  y += 22;
  drawRow('TOTAL', formatRupiah(receipt.total), y, true, 14, '#1E1E1E', '#1E1E1E');

  // Rincian Tunai & Kembalian (jika metode Cash)
  if (typeof receipt.cashReceived === 'number') {
    y += 18;
    drawRow('Tunai (Cash)', formatRupiah(receipt.cashReceived), y, false, 11);
    y += 17;
    drawRow(
      'Kembalian',
      formatRupiah(receipt.changeAmount || 0),
      y,
      true,
      11,
      '#525252',
      '#1E1E1E'
    );
  }

  y += 18;
  drawRow('STATUS', 'LUNAS / PAID', y, true, 11, '#525252', '#15803D');

  y += 16;
  drawDashedLine(y);

  // Footer
  y += 22;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E1E1E';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText('Terima kasih telah berkunjung!', width / 2, y);

  y += 16;
  ctx.fillStyle = '#737373';
  ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText('Wi-Fi: KopiRuang_Guest | Pass: seduhpagi', width / 2, y);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal membuat gambar struk'));
    }, 'image/png');
  });
}

export function ReceiptPrint({ receipt, onClose }: ReceiptPrintProps) {
  const [copiedImage, setCopiedImage] = useState(false);
  const [waPhone, setWaPhone] = useState('');

  if (!receipt) return null;

  // Salin gambar struk PNG langsung ke clipboard (tinggal Paste di WhatsApp)
  const handleCopyImage = async () => {
    try {
      const blob = await renderReceiptToPngBlob(receipt);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 3000);
    } catch {
      alert('Browser memblokir salin gambar otomatis. Gunakan tombol Download PNG.');
    }
  };

  // Unduh gambar struk ke perangkat sebagai file .png
  const handleDownloadImage = async () => {
    const blob = await renderReceiptToPngBlob(receipt);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Struk-${receipt.orderCode.replace('#', '')}.png`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Salin gambar struk sekaligus buka chat WhatsApp pelanggan
  const handleCopyAndOpenWa = async () => {
    await handleCopyImage();
    const cleanPhone = formatIndoPhone(waPhone);
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}`
      : `https://wa.me/`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Status Berhasil */}
        <div className="no-print flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-xs font-bold">Payment Confirmed</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-[#FAF8F5] flex items-center justify-center text-neutral-500 hover:text-black"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Kertas Struk Thermal */}
        <div className="printable-area bg-[#FFFEFA] border border-neutral-200/80 rounded-2xl p-4 font-mono text-[11px] leading-relaxed text-[#1E1E1E] space-y-3">
          <div className="text-center border-b border-dashed border-neutral-400 pb-3 space-y-0.5">
            <h3 className="font-bold text-sm uppercase tracking-widest">
              KOPI &amp; RUANG
            </h3>
            <p className="text-[10px] text-neutral-600">
              Artisan Coffee &amp; Kitchen
            </p>
            <p className="text-[10px] text-neutral-500">
              Jl. Margonda Raya No. 88, Depok
            </p>
          </div>

          <div className="text-[10px] space-y-0.5 border-b border-dashed border-neutral-400 pb-2.5">
            <div className="flex justify-between">
              <span className="text-neutral-500">No. Order</span>
              <span className="font-bold">{receipt.orderCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Waktu</span>
              <span>
                {new Date(receipt.createdAt).toLocaleString('id-ID', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Pelanggan</span>
              <span>{receipt.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Meja / Tipe</span>
              <span>{receipt.tableNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Pembayaran</span>
              <span className="font-semibold">{receipt.paymentMethod}</span>
            </div>
          </div>

          <div className="space-y-2 border-b border-dashed border-neutral-400 pb-2.5">
            {receipt.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="font-semibold">{item.name}</div>
                <div className="flex justify-between text-[10px] text-neutral-700">
                  <span>
                    {item.quantity} x {formatRupiah(item.price)}
                  </span>
                  <span className="font-semibold text-[#1E1E1E]">
                    {formatRupiah(item.price * item.quantity)}
                  </span>
                </div>
                {item.modifiers && (
                  <p className="text-[9px] text-neutral-500">
                    ({item.modifiers})
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1 text-[10px]">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal</span>
              <span>{formatRupiah(receipt.subtotal)}</span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>PB1 Tax (10%)</span>
              <span>{formatRupiah(receipt.tax)}</span>
            </div>
            <div className="flex justify-between font-bold text-xs pt-1.5 mt-1 border-t border-dashed border-neutral-400">
              <span>TOTAL</span>
              <span>{formatRupiah(receipt.total)}</span>
            </div>

            {typeof receipt.cashReceived === 'number' && (
              <>
                <div className="flex justify-between text-[10px] text-neutral-600 pt-0.5">
                  <span>Tunai (Cash)</span>
                  <span>{formatRupiah(receipt.cashReceived)}</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold text-[#1E1E1E]">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receipt.changeAmount || 0)}</span>
                </div>
              </>
            )}

            <div className="flex justify-between text-[10px] text-neutral-600 pt-0.5">
              <span>STATUS</span>
              <span className="font-bold text-emerald-700">LUNAS / PAID</span>
            </div>
          </div>

          <div className="text-center text-[9px] text-neutral-500 pt-2 border-t border-dashed border-neutral-400 space-y-0.5">
            <p className="font-semibold text-[#1E1E1E]">
              Terima kasih telah berkunjung!
            </p>
            <p>Wi-Fi: KopiRuang_Guest | Pass: seduhpagi</p>
          </div>
        </div>

        {/* Kontrol Gambar Struk untuk WhatsApp */}
        <div className="no-print bg-[#FAF8F5] p-3 rounded-2xl border border-neutral-200/70 space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleCopyImage}
              className="py-2 px-2.5 rounded-xl bg-white hover:bg-neutral-100 border border-neutral-200 text-[11px] font-semibold text-[#1E1E1E] flex items-center justify-center gap-1.5 transition-colors"
            >
              {copiedImage ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Gambar Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Copy Gambar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadImage}
              className="py-2 px-2.5 rounded-xl bg-white hover:bg-neutral-100 border border-neutral-200 text-[11px] font-semibold text-[#1E1E1E] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-neutral-500" />
              <span>Save PNG</span>
            </button>
          </div>

          <div className="flex gap-1.5">
            <input
              type="tel"
              value={waPhone}
              onChange={(e) => setWaPhone(e.target.value)}
              placeholder="No. WA (cth: 0812...)"
              className="flex-1 bg-white border border-neutral-200 rounded-xl px-3 py-2 text-[11px] focus:outline-none focus:border-emerald-600"
            />
            <button
              type="button"
              onClick={handleCopyAndOpenWa}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
              title="Salin gambar struk & buka chat WhatsApp"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Copy &amp; WA</span>
            </button>
          </div>
          <p className="text-[10px] text-neutral-400 text-center">
            Setelah WA terbuka, tekan <b>Ctrl + V</b> untuk mengirim gambar struk
          </p>
        </div>

        {/* Tombol Cetak & Tutup */}
        <div className="no-print grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
          >
            Done
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 rounded-xl bg-[#2D5A4C] hover:bg-[#23473C] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Struk</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReceiptPrint;