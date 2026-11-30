'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Smartphone, Loader2 } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    async function check() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
    check();
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-600">
        <Smartphone className="h-6 w-6 text-white" />
      </div>
      {/* FIXED: PhoneHub, not Eminent Phones — home is public */}
      <p className="mt-4 text-xl font-semibold text-green-600" style={{ fontFamily: 'Georgia, serif' }}>PhoneHub</p>
      <p className="mt-1 text-xs text-neutral-400">Buy, Sell & Swap Phones</p>
      <div className="mt-6 flex items-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin text-green-600" /> Loading...
      </div>
    </div>
  );
}