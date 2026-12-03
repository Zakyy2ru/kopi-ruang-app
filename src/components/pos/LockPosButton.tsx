'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export function LockPosButton() {
  const router = useRouter();
  const [locking, setLocking] = useState(false);

  const handleLock = async () => {
    setLocking(true);
    try {
      await fetch('/api/auth/pin', { method: 'DELETE' });
      router.push('/staff-login');
      router.refresh();
    } finally {
      setLocking(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLock}
      disabled={locking}
      className="flex flex-col items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-red-600 transition-colors group"
      title="Kunci layar kasir & keluar ke halaman PIN"
    >
      <div className="p-2.5 rounded-xl bg-neutral-100 group-hover:bg-red-50 transition-colors">
        <Lock className="w-5 h-5" />
      </div>
      <span>{locking ? 'Locking' : 'Lock POS'}</span>
    </button>
  );
}