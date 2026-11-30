import './globals.css';
import { Inter } from 'next/font/google';
import AppShell from '@/components/AppShell';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'PhoneHub — Buy, Sell & Swap Phones',
  description: 'Multi-vendor platform for phone vendors',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-white text-black antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}