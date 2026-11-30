'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ShieldCheck } from 'lucide-react';

export default function AdminLinkClient() {
  const [show, setShow] = useState(false);
  const [checked, setChecked] = useState(false);
  const pathname = usePathname();

  const isPublic = pathname === '/' || pathname === '/login' || pathname === '/signup';

  useEffect(() => {
    async function check() {
      // FIX: Never show on public pages
      if (isPublic) { setShow(false); setChecked(true); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setChecked(true); return; }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (profile?.role === 'super_admin' || profile?.role === 'admin') setShow(true);
      setChecked(true);
    }
    check();
  }, [isPublic]);

  if (!checked) return null;
  if (!show) return null;

  const active = pathname === '/admin';

  return (
    <Link
      href="/admin"
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? 'bg-green-600 text-white' : 'text-black hover:bg-green-50 hover:text-green-700'}`}
    >
      <ShieldCheck className="h-5 w-5 shrink-0" /> Super Admin
    </Link>
  );
}