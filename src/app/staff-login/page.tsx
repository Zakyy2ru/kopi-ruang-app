'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Lock, Delete, ArrowRight, Coffee, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function PinLoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('from') || '/pos';

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAppend = (digit: string) => {
    if (pin.length >= 6 || loading) return;
    setError('');
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (loading) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pin.length < 4 || loading) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || data.message || 'PIN salah');
        setPin('');
        setLoading(false);
        return;
      }

      // Langsung muat ulang ke /pos agar middleware membaca cookie baru
      window.location.assign(redirectTo);
    } catch {
      setError('Gagal terhubung ke server');
      setLoading(false);
    }
  };

  // Otomatis submit saat 6 digit terisi
  useEffect(() => {
    if (pin.length === 6) {
      handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  // Mendukung input dari keyboard fisik
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) handleAppend(e.key);
      if (e.key === 'Backspace') handleBackspace();
      if (e.key === 'Enter') handleSubmit();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-3xl border border-neutral-200/80 p-7 shadow-xs space-y-6">
        {/* Header Brand */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#2D5A4C] text-white flex items-center justify-center mx-auto">
            <Coffee className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#1E1E1E]">Kopi &amp; Ruang Staff</h1>
            <p className="text-xs text-neutral-500">
              Masukkan 6-digit PIN Kasir untuk membuka terminal POS
            </p>
          </div>
        </div>

        {/* Indikator Titik PIN */}
        <div className="space-y-2">
          <div className="flex justify-center gap-3 py-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all ${
                  idx < pin.length
                    ? 'bg-[#2D5A4C] scale-110'
                    : 'bg-neutral-200'
                }`}
              />
            ))}
          </div>

          {error && (
            <p className="text-center text-xs font-medium text-red-600">{error}</p>
          )}
        </div>

        {/* Keypad Numerik */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleAppend(digit)}
              disabled={loading}
              className="h-13 py-3.5 rounded-2xl bg-[#FAF8F5] hover:bg-neutral-200/70 active:scale-95 text-base font-bold text-[#1E1E1E] transition-all"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleBackspace}
            disabled={loading || pin.length === 0}
            className="py-3.5 rounded-2xl bg-[#FAF8F5] hover:bg-red-50 text-neutral-600 hover:text-red-600 flex items-center justify-center transition-colors disabled:opacity-40"
            title="Hapus"
          >
            <Delete className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleAppend('0')}
            disabled={loading}
            className="py-3.5 rounded-2xl bg-[#FAF8F5] hover:bg-neutral-200/70 active:scale-95 text-base font-bold text-[#1E1E1E] transition-all"
          >
            0
          </button>

          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={loading || pin.length < 4}
            className="py-3.5 rounded-2xl bg-[#2D5A4C] hover:bg-[#23473C] disabled:opacity-40 text-white flex items-center justify-center transition-colors"
            title="Masuk"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-400 pt-1">
          <Lock className="w-3 h-3" />
          <span>Protected Cashier &amp; Kitchen Access</span>
        </div>

        <div className="pt-4 mt-4 border-t border-neutral-100 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#2D5A4C] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Utama</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function StaffLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <PinLoginForm />
    </Suspense>
  );
}