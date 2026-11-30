'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import ShopName from '@/components/ShopName';
import { Search, Plus, Package, AlertCircle, Loader2 } from 'lucide-react';

type PhoneRow = {
  id: string;
  brand: string;
  model: string;
  storage: string | null;
  ram: string | null;
  condition: string | null;
  color: string | null;
  imei: string | null;
  cost_price: number | null;
  selling_price: number | null;
  qty: number | null;
  status: string | null;
  image_url: string | null;
};

const CONDITIONS = ['All', 'New', 'Fairly Used', 'UK Used'];

export default function InventoryPage() {
  const [phones, setPhones] = useState<PhoneRow[]>([]);
  const [search, setSearch] = useState('');
  const [condition, setCondition] = useState('All');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function load() {
      // FIXED: getSession (cookie, instant) — not getUser (network, slow)
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { window.location.href = '/login'; return; }

      // FIXED: maybeSingle — returns null, doesn't crash on RLS
      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('shop_id')
        .eq('id', session.user.id)
        .maybeSingle();

      if (profileErr) { setErrorMsg('Profile error: ' + profileErr.message); setLoading(false); return; }
      if (!profile?.shop_id) { setErrorMsg('No shop linked to this account.'); setLoading(false); return; }

      // FIXED: limit 100 + real error handling — was loading all rows with no error
      const { data, error } = await supabase
        .from('phones')
        .select('id, brand, model, storage, ram, condition, color, imei, cost_price, selling_price, qty, status, image_url')
        .eq('shop_id', profile.shop_id as string)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) { setErrorMsg('Inventory error: ' + error.message); setLoading(false); return; }
      if (data) setPhones(data as PhoneRow[]);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = phones.filter((p) => {
    const matchesSearch = `${p.brand} ${p.model} ${p.imei || ''} ${p.color || ''}`.toLowerCase().includes(search.toLowerCase());
    const matchesCondition = condition === 'All' || p.condition === condition;
    return matchesSearch && matchesCondition;
  });

  const totalQty = phones.reduce((s, p) => s + (p.qty || 0), 0);
  const stockValue = phones.reduce((s, p) => s + ((p.qty || 0) * (Number(p.selling_price) || 0)), 0);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-neutral-50 text-sm text-neutral-500">
        <Loader2 className="h-5 w-5 animate-spin text-green-600" /> Loading Inventory...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-black">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <ShopName />
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: 'Georgia, serif' }}>Inventory</h1>
            <p className="mt-1 text-sm text-neutral-500">{filtered.length} showing • {phones.length} phones • {totalQty} in stock • Value ₦{stockValue.toLocaleString()}</p>
          </div>
          <Link href="/buy" className="flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700">
            <Plus className="h-4 w-4" /> Buy Phone
          </Link>
        </div>

        {errorMsg && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by brand, model, IMEI, color..." className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
          </div>
          <select value={condition} onChange={(e) => setCondition(e.target.value)} className="rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600">
            {CONDITIONS.map((c) => (<option key={c} value={c}>{c === 'All' ? 'All Conditions' : c}</option>))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-8 text-center">
            <Package className="mx-auto h-8 w-8 text-neutral-300" />
            <p className="mt-2 text-sm font-medium text-black">No phones found</p>
            <p className="mt-1 text-sm text-neutral-500">Try a different search or condition, or add a new phone.</p>
            <Link href="/buy" className="mt-4 inline-flex rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Buy Phone</Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:shadow-md">
                {p.image_url ? (
                  <div className="relative h-44 w-full bg-neutral-100">
                    <Image src={p.image_url} alt={`${p.brand} ${p.model}`} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
                  </div>
                ) : (
                  <div className="flex h-44 w-full items-center justify-center bg-neutral-100 text-sm text-neutral-400">No Photo</div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-medium leading-tight" style={{ fontFamily: 'Georgia, serif' }}>{p.brand} {p.model}</h2>
                    <span className={`shrink-0 rounded-full px-2 py-1 text- font-medium ${p.status === 'sold' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>{p.status || 'available'}</span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">{p.condition || '—'} • {p.color || '—'} • {p.storage || '—'} • {p.ram || '—'} • Qty: {p.qty ?? 0}</p>
                  <p className="mt-1 truncate text-xs text-neutral-500">IMEI: {p.imei || '—'}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                    <span className="text-base font-semibold text-green-600">₦{Number(p.selling_price || 0).toLocaleString()}</span>
                    <span className="text-xs text-neutral-500">Cost ₦{Number(p.cost_price || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}