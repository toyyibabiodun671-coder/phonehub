'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ShopName from '@/components/ShopName';
import AdminLinkClient from '@/components/AdminLinkClient';
import MobileMenu from '@/components/MobileMenu';
import LogoutButton from '@/components/LogoutButton';
import { LayoutDashboard, Package, ShoppingCart, Banknote, Repeat, Headphones, Users, Receipt, UserRound, Settings } from 'lucide-react';

const nav = [
  { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/inventory', label: 'Inventory', Icon: Package },
  { href: '/buy', label: 'Buy Phone', Icon: ShoppingCart },
  { href: '/sell', label: 'Sell Phone', Icon: Banknote },
  { href: '/swap', label: 'Swap', Icon: Repeat },
  { href: '/accessories', label: 'Accessories', Icon: Headphones },
  { href: '/customers', label: 'Customers', Icon: Users },
  { href: '/transactions', label: 'Transactions', Icon: Receipt },
  { href: '/staff', label: 'Staff', Icon: UserRound },
  { href: '/settings', label: 'Settings', Icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = pathname === '/' || pathname === '/login' || pathname === '/signup';

  if (isPublic) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <>
      <MobileMenu />
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-neutral-200 bg-white p-6 md:block">
          <div className="mb-8"><ShopName /></div>
          <nav className="space-y-1">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${pathname === item.href ? 'bg-green-600 text-white' : 'text-neutral-600 hover:bg-green-50 hover:text-green-700'}`}>
                <item.Icon className="h-4 w-4" /> {item.label}
              </Link>
            ))}
            <AdminLinkClient />
            {/* NEW: Logout at bottom of sidebar */}
            <div className="mt-6 border-t border-neutral-200 pt-3">
              <LogoutButton />
            </div>
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-6 md:p-8">{children}</main>
      </div>
    </>
  );
}