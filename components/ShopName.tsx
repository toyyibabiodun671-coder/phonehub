'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function ShopName() {
  const pathname = usePathname();
  const [shopName, setShopName] = useState('PhoneHub');
  const [plan, setPlan] = useState('FREE');

  const isPublic = pathname === '/' || pathname === '/login' || pathname === '/signup';

  useEffect(() => {
    async function load() {
      // FIX: Public pages NEVER show shop name, even if session still exists
      if (isPublic) {
        setShopName('PhoneHub');
        setPlan('FREE');
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setShopName('PhoneHub');
        setPlan('FREE');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('shop_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.shop_id) return;

      const { data: shop } = await supabase
        .from('shops')
        .select('shop_name, plan')
        .eq('id', profile.shop_id)
        .maybeSingle();

      if (shop) {
        setShopName(shop.shop_name || 'PhoneHub');
        setPlan(shop.plan || 'FREE');
      }
    }
    load();
  }, [isPublic, pathname]);

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-green-600" style={{ fontFamily: 'Georgia, serif' }}>{shopName}</h1>
      <p className="mt-1 text-xs font-medium text-neutral-500">{plan} Plan • PhoneHub</p>
    </div>
  );
}