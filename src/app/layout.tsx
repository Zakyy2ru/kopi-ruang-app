import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  title: {
    default: 'Kopi & Ruang — Cafe & Self-Order',
    template: '%s | Kopi & Ruang',
  },
  description: 'A good cup. A little pause. Hybrid POS & QR Self-Order System.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={jakartaSans.variable}>
      <body className="font-sans bg-[#FAF8F5] text-[#1E1E1E] min-h-screen">
        {children}
      </body>
    </html>
  );
}