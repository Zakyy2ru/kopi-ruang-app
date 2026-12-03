import Link from 'next/link';
import {
  Coffee,
  LayoutGrid,
  Bell,
  Grid2X2,
  UtensilsCrossed,
  BarChart3,
} from 'lucide-react';
import { LockPosButton } from '@/components/pos/LockPosButton';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cashier POS',
};
export default function PosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col">
      {/* Top Mode Switcher Bar */}
      <header className="min-h-12 bg-white border-b border-neutral-200/80 px-3 sm:px-6 py-1.5 flex items-center justify-between gap-2 text-xs sticky top-0 z-30">
        <span className="hidden md:inline font-semibold tracking-wider text-neutral-400 uppercase">
          WORKSPACE
        </span>

        <div className="flex items-center gap-1 sm:gap-2 bg-[#FAF8F5] p-1 rounded-xl border border-neutral-200/60 mx-auto md:mx-0">
          <span className="bg-[#2D5A4C] text-white font-medium px-2.5 sm:px-3 py-1 rounded-lg whitespace-nowrap text-[11px] sm:text-xs">
            Cashier POS
          </span>
          <Link
            href="/menu?table=04"
            className="text-neutral-500 hover:text-[#1E1E1E] px-2.5 sm:px-3 py-1 whitespace-nowrap text-[11px] sm:text-xs"
          >
            Customer QR Mode
          </Link>
        </div>

        <span className="hidden sm:flex text-emerald-600 font-medium items-center gap-1.5 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Online
        </span>
      </header>

      <div className="flex-1 flex flex-col md:flex-row pb-16 md:pb-0">
        {/* Desktop & Tablet Slim Sidebar */}
        <aside className="hidden md:flex w-20 bg-white border-r border-neutral-200/80 py-5 flex-col items-center gap-6 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#C86D51] text-white flex items-center justify-center">
            <Coffee className="w-5 h-5" />
          </div>

          <nav className="flex flex-col gap-4 text-[11px] font-medium text-neutral-500">
            <Link href="/pos" className="flex flex-col items-center gap-1 text-[#2D5A4C]">
              <div className="p-2.5 rounded-xl bg-[#2D5A4C]/10">
                <LayoutGrid className="w-5 h-5" />
              </div>
              <span>Register</span>
            </Link>
            <Link href="/queue" className="flex flex-col items-center gap-1 hover:text-[#1E1E1E]">
              <div className="p-2.5 rounded-xl">
                <Bell className="w-5 h-5" />
              </div>
              <span>QR orders</span>
            </Link>
            <Link href="/tables" className="flex flex-col items-center gap-1 hover:text-[#1E1E1E]">
              <div className="p-2.5 rounded-xl">
                <Grid2X2 className="w-5 h-5" />
              </div>
              <span>Tables</span>
            </Link>
            <Link href="/menus" className="flex flex-col items-center gap-1 hover:text-[#1E1E1E]">
              <div className="p-2.5 rounded-xl">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <span>Menus</span>
            </Link>
            <Link href="/reports" className="flex flex-col items-center gap-1 hover:text-[#1E1E1E]">
              <div className="p-2.5 rounded-xl">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span>Reports</span>
            </Link>
          </nav>

          {/* Tombol Lock / Logout di Bagian Bawah Sidebar */}
          <div className="mt-auto pt-4 border-t border-neutral-100">
            <LockPosButton />
          </div>
        </aside>

        {/* Main POS Workspace */}
        <main className="flex-1 min-w-0">{children}</main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-neutral-200/90 px-2 py-1.5 flex items-center justify-around text-[10px] font-medium text-neutral-500">
          <Link href="/pos" className="flex flex-col items-center gap-0.5 text-[#2D5A4C] px-2 py-1">
            <LayoutGrid className="w-4 h-4" />
            <span>Register</span>
          </Link>
          <Link href="/queue" className="flex flex-col items-center gap-0.5 hover:text-[#1E1E1E] px-2 py-1">
            <Bell className="w-4 h-4" />
            <span>QR Orders</span>
          </Link>
          <Link href="/tables" className="flex flex-col items-center gap-0.5 hover:text-[#1E1E1E] px-2 py-1">
            <Grid2X2 className="w-4 h-4" />
            <span>Tables</span>
          </Link>
          <Link href="/menus" className="flex flex-col items-center gap-0.5 hover:text-[#1E1E1E] px-2 py-1">
            <UtensilsCrossed className="w-4 h-4" />
            <span>Menus</span>
          </Link>
          <Link href="/reports" className="flex flex-col items-center gap-0.5 hover:text-[#1E1E1E] px-2 py-1">
            <BarChart3 className="w-4 h-4" />
            <span>Reports</span>
          </Link>
          <div className="px-1">
            <LockPosButton />
          </div>
        </nav>
      </div>
    </div>
  );
}