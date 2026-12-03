'use client';

import { X, Printer, ExternalLink } from 'lucide-react';

interface QrGeneratorModalProps {
  isOpen: boolean;
  tableNumber: string;
  onClose: () => void;
}

export default function QrGeneratorModal({
  isOpen,
  tableNumber,
  onClose,
}: QrGeneratorModalProps) {
  if (!isOpen) return null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const orderUrl = `${origin}/menu?table=${tableNumber}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    orderUrl
  )}`;

  const handlePrintQr = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-xl text-center space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <h3 className="text-base font-bold text-[#1E1E1E]">
            Table {tableNumber} — Self-Order QR
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center text-neutral-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-neutral-200/70 flex flex-col items-center space-y-3">
          <span className="text-xs font-bold tracking-widest uppercase text-[#2D5A4C]">
            Kopi & Ruang
          </span>
          <div className="bg-white p-3 rounded-2xl shadow-xs">
            <img
              src={qrImageUrl}
              alt={`QR Table ${tableNumber}`}
              className="w-48 h-48 object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold text-[#1E1E1E]">TABLE {tableNumber}</p>
            <p className="text-[11px] text-neutral-500">
              Scan kamera untuk melihat menu & pesan langsung
            </p>
          </div>
        </div>

        <div className="text-[11px] text-neutral-400 break-all bg-neutral-50 px-3 py-2 rounded-xl">
          {orderUrl}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <a
            href={orderUrl}
            target="_blank"
            rel="noreferrer"
            className="py-2.5 px-3 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Test Link</span>
          </a>
          <button
            type="button"
            onClick={handlePrintQr}
            className="py-2.5 px-3 rounded-xl bg-[#2D5A4C] hover:bg-[#23473C] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}