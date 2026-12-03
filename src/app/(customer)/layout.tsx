import Link from 'next/link';
import { Coffee } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Order Menu',
};
export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E1E1E] flex justify-center">
      <main className="w-full max-w-md min-h-screen bg-[#FAF8F5] flex flex-col shadow-xs">
        {children}
      </main>
    </div>
  );
}