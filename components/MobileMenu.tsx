'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ShopName from './ShopName';
import AdminLinkClient from './AdminLinkClient';
import LogoutButton from './LogoutButton';
import { LayoutDashboard, Package, ShoppingCart, Banknote, Repeat, Headphones, Users, Receipt, UserRound, Settings, Menu, X } from 'lucide-react';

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

export default function MobileMenu() {
  const pathname = usePathname();

  // FIX: No menu at all on public pages — no Eminent Phones, no Super Admin before login
  if (pathname === '/' || pathname === '/login' || pathname === '/signup') return null;

  return (
    <div className="md:hidden">
      <details className="group">
        <summary className="flex list-none items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 [&::-webkit-details-marker]:hidden">
          <ShopName />
          <span className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white">
            <span className="group-open:hidden flex items-center gap-1.5"><Menu className="h-4 w-4" /> Menu</span>
            <span className="hidden group-open:flex items-center gap-1.5"><X className="h-4 w-4" /> Close</span>
          </span>
        </summary>
        <nav className="border-b border-neutral-200 bg-white px-4 py-3">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-black hover:bg-green-50 hover:text-green-700"
            >
              <item.Icon className="h-4 w-4 text-green-600" />
              {item.label}
            </Link>
          ))}
          <AdminLinkClient />
          {/* NEW: Logout at bottom of mobile menu */}
          <div className="mt-3 border-t border-neutral-200 pt-3">
            <LogoutButton />
          </div>
        </nav>
      </details>
    </div>
  );
}