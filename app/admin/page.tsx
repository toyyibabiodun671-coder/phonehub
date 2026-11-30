'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Store, Smartphone, Receipt, ShieldAlert, AlertCircle, Loader2 } from 'lucide-react';

type Shop = { id: string; shop_name: string; plan: string | null; created_at: string };

export default function AdminPage() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [totalPhones, setTotalPhones] = useState(0);
  const [totalSales, setTotalSales] = useState(0);
  const [status, setStatus] = useState<'loading' | 'no-session' | 'not-admin' | 'ready'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) setStatus((s) => (s === 'loading' ? 'no-session' : s));
    }, 5000);

    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        clearTimeout(timeout);
        if (!cancelled) setStatus('no-session');
        return;
      }
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle();
      if (profileErr) {
        clearTimeout(timeout);
        if (!cancelled) { setErrorMsg('Profile error: ' + profileErr.message); setStatus('not-admin'); }
        return;
      }
      if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
        clearTimeout(timeout);
        if (!cancelled) setStatus('not-admin');
        return;
      }
      // FIXED: limit + error handling — was silent if shops query failed by RLS
      const [shopsRes, phonesRes, salesRes] = await Promise.all([
        supabase.from('shops').select('id, shop_name, plan, created_at').order('created_at', { ascending: false }).limit(100),
        supabase.from('phones').select('id', { count: 'exact', head: true }),
        supabase.from('sales').select('id', { count: 'exact', head: true }),
      ]);
      if (cancelled) return;
      clearTimeout(timeout);
      if (shopsRes.error) { setErrorMsg('Shops error: ' + shopsRes.error.message); setStatus('ready'); return; }
      // FIXED: Don't block page if counts fail by RLS — show shops anyway, counts stay 0 with warning
      if (phonesRes.error || salesRes.error) {
        setErrorMsg('Shops loaded, but phone/sales counts blocked by RLS (super_admin cannot read all shops yet). Shops below are correct.');
      }
      setShops((shopsRes.data ?? []) as Shop[]);
      setTotalPhones(phonesRes.count ?? 0);
      setTotalSales(salesRes.count ?? 0);
      setStatus('ready');
    }
    load();
    return () => { cancelled = true; clearTimeout(timeout); };
  }, []);

  if (status === 'loading') {
    return (
      <div className="flex min-h- items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-5 w-5 animate-spin text-green-600" /> Loading admin...
      </div>
    );
  }

  if (status === 'no-session') {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
        <p className="font-medium text-black">You are not logged in on this device</p>
        <p className="mt-1 text-sm text-neutral-500">Desktop login does not log in your phone. Login again on this phone.</p>
        <a href="/login" className="mt-4 inline-block rounded-xl bg-green-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-green-700">Go to Login</a>
      </div>
    );
  }

  if (status === 'not-admin') {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-neutral-300" />
        <p className="mt-2 font-medium text-black">Access denied</p>
        <p className="mt-1 text-sm text-neutral-500">{errorMsg || 'This account is not a Super Admin.'}</p>
        <a href="/dashboard" className="mt-4 inline-block rounded-xl bg-green-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-green-700">Back to Dashboard</a>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-black" style={{ fontFamily: 'Georgia, serif' }}>Super Admin</h1>
        <p className="mt-1 text-sm text-neutral-500">PhoneHub owner view — all vendors in one place.</p>
      </div>

      {errorMsg && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMsg}
        </p>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-5"><div className="flex items-center gap-2 text-sm text-neutral-500"><Store className="h-4 w-4" /> Total Vendors</div><p className="mt-2 text-3xl font-semibold text-black">{shops.length}</p></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-5"><div className="flex items-center gap-2 text-sm text-neutral-500"><Smartphone className="h-4 w-4" /> Total Phones</div><p className="mt-2 text-3xl font-semibold text-black">{totalPhones}</p></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-5"><div className="flex items-center gap-2 text-sm text-neutral-500"><Receipt className="h-4 w-4" /> Total Sales</div><p className="mt-2 text-3xl font-semibold text-green-600">{totalSales}</p></div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full min-w- text-left text-sm">
          <thead className="bg-black text-white"><tr><th className="px-4 py-3 font-medium">Shop Name</th><th className="px-4 py-3 font-medium">Plan</th><th className="px-4 py-3 font-medium">Joined</th></tr></thead>
          <tbody>
            {shops.map((s) => (
              <tr key={s.id} className="border-t border-neutral-100 hover:bg-neutral-50"><td className="px-4 py-3 font-medium text-black">{s.shop_name}</td><td className="px-4 py-3"><span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">{s.plan || 'FREE'}</span></td><td className="px-4 py-3 text-neutral-600">{new Date(s.created_at).toLocaleDateString()}</td></tr>
            ))}
          </tbody>
        </table>
        {shops.length === 0 && <p className="p-6 text-center text-sm text-neutral-500">No shops yet.</p>}
      </div>
    </div>
  );
}