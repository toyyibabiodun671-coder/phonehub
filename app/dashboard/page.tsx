'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ShopName from '@/components/ShopName';

type ShopRow = { shop_name: string; plan: string };
type PhoneRow = { id: string; brand: string; model: string; condition: string; status: string; qty: number; selling_price: number; cost_price: number };
type SaleRow = { id: string; customer_name: string; total: number; type: string; payment_method: string; created_at: string };
type SwapRow = { id: string; customer_name: string; old_phone: string; balance: number; status: string; created_at: string };
type AccessoryRow = { id: string; name: string; qty: number; selling_price: number };

const headingStyle = { fontFamily: 'Georgia, serif' };

export default function DashboardPage() {
  const [shop, setShop] = useState<ShopRow | null>(null);
  const [phones, setPhones] = useState<PhoneRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [swaps, setSwaps] = useState<SwapRow[]>([]);
  const [accessories, setAccessories] = useState<AccessoryRow[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [search, setSearch] = useState('');
  const [dark, setDark] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function load() {
      // FIXED: getSession (instant, cookie) not getUser (network)
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { window.location.href = '/login'; return; }

      // FIXED: maybeSingle not single — returns null, doesn't crash
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
      if (profileErr) { setErrorMsg('Profile error: ' + profileErr.message); setLoading(false); return; }
      if (!profile?.shop_id) { setErrorMsg('No shop linked to this account.'); setLoading(false); return; }

      const shopId = profile.shop_id as string;
      const [shopRes, phoneRes, saleRes, swapRes, accRes, custRes] = await Promise.all([
        // FIXED: removed status — shops table has no status column
        supabase.from('shops').select('shop_name, plan').eq('id', shopId).maybeSingle(),
        supabase.from('phones').select('id, brand, model, condition, status, qty, selling_price, cost_price').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(50),
        supabase.from('sales').select('id, customer_name, total, type, payment_method, created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
        supabase.from('swaps').select('id, customer_name, old_phone, balance, status, created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
        supabase.from('accessories').select('id, name, qty, selling_price').eq('shop_id', shopId).limit(50),
        supabase.from('customers').select('id', { count: 'exact' }).eq('shop_id', shopId),
      ]);

      // Show real error instead of infinite Loading
      if (shopRes.error) { setErrorMsg('Shop error: ' + shopRes.error.message); setLoading(false); return; }
      if (phoneRes.error) { setErrorMsg('Phones error: ' + phoneRes.error.message); setLoading(false); return; }

      if (shopRes.data) setShop(shopRes.data as ShopRow);
      if (phoneRes.data) setPhones(phoneRes.data as PhoneRow[]);
      if (saleRes.data) setSales(saleRes.data as SaleRow[]);
      if (swapRes.data) setSwaps(swapRes.data as SwapRow[]);
      if (accRes.data) setAccessories(accRes.data as AccessoryRow[]);
      setCustomerCount(custRes.count || 0);
      setLoading(false);
    }
    load();
  }, []);

  const totalPhoneQty = phones.reduce((s, p) => s + (p.qty || 0), 0);
  const stockValue = phones.reduce((s, p) => s + ((p.qty || 0) * (Number(p.selling_price) || 0)), 0);
  const totalSalesValue = sales.reduce((s, x) => s + (Number(x.total) || 0), 0);
  const totalAccessoryQty = accessories.reduce((s, a) => s + (a.qty || 0), 0);
  const lowStock = phones.filter((p) => (p.qty || 0) <= 1);
  const filteredPhones = phones.filter((p) => `${p.brand} ${p.model} ${p.condition}`.toLowerCase().includes(search.toLowerCase()));

  const bg = dark ? 'bg-black text-white' : 'bg-neutral-50 text-black';
  const card = dark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200';
  const rowBorder = dark ? 'border-neutral-800' : 'border-neutral-100';
  const inputCls = dark ? 'bg-neutral-900 border-neutral-700 text-white placeholder:text-neutral-500' : 'bg-white border-neutral-300 text-black placeholder:text-neutral-400';

  if (loading) return <div className={`flex min-h-screen items-center justify-center ${bg}`}>Loading Dashboard...</div>;

  return (
    <div className={`min-h-screen ${bg}`}>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex items-center justify-between gap-4">
          <ShopName />
          <button onClick={() => setDark(!dark)} className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700">
            {dark ? 'Light' : 'Dark'}
          </button>
        </div>

        {errorMsg && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errorMsg}</p>}

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className={`rounded-xl border p-4 ${card}`}><p className="text-xs text-neutral-500">Phones in Stock</p><p className="mt-1 text-2xl font-semibold" style={headingStyle}>{totalPhoneQty}</p><p className="text-xs text-neutral-500">Value ₦{stockValue.toLocaleString()}</p></div>
          <div className={`rounded-xl border p-4 ${card}`}><p className="text-xs text-neutral-500">Recent Sales</p><p className="mt-1 text-2xl font-semibold" style={headingStyle}>₦{totalSalesValue.toLocaleString()}</p><p className="text-xs text-neutral-500">{sales.length} sales</p></div>
          <div className={`rounded-xl border p-4 ${card}`}><p className="text-xs text-neutral-500">Customers</p><p className="mt-1 text-2xl font-semibold" style={headingStyle}>{customerCount}</p><p className="text-xs text-neutral-500">{totalAccessoryQty} accessories</p></div>
          <div className={`rounded-xl border p-4 ${card}`}><p className="text-xs text-neutral-500">Swaps</p><p className="mt-1 text-2xl font-semibold" style={headingStyle}>{swaps.length}</p><p className="text-xs text-neutral-500">{lowStock.length} low stock</p></div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/buy" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Buy Phone</Link>
          <Link href="/sell" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Sell Phone</Link>
          <Link href="/swap" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Swap Phone</Link>
          <Link href="/inventory" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Inventory</Link>
          <Link href="/customers" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Customers</Link>
        </div>

        <div className="mt-6">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search phones..." className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-green-600 ${inputCls}`} />
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className={`rounded-xl border p-4 ${card}`}>
            <h2 className="font-medium" style={headingStyle}>Phones in Stock</h2>
            {filteredPhones.length === 0 ? <p className="mt-2 text-sm text-neutral-500">No phones found.</p> : filteredPhones.slice(0, 10).map((p) => (
              <div key={p.id} className={`mt-2 flex items-center justify-between border-b pb-2 last:border-0 ${rowBorder}`}>
                <span className="text-sm">{p.brand} {p.model} • {p.condition} • Qty: {p.qty}</span>
                <span className="text-sm font-medium">₦{Number(p.selling_price).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className={`rounded-xl border p-4 ${card}`}>
            <h2 className="font-medium" style={headingStyle}>Recent Sales</h2>
            {sales.length === 0 ? <p className="mt-2 text-sm text-neutral-500">No sales yet.</p> : sales.map((s) => (
              <div key={s.id} className={`mt-2 flex items-center justify-between border-b pb-2 last:border-0 ${rowBorder}`}>
                <span className="text-sm">{s.customer_name} • {s.type} • {s.payment_method}</span>
                <span className="text-sm font-medium">₦{Number(s.total).toLocaleString()}</span>
              </div>
            ))}
            <h2 className="mt-4 font-medium" style={headingStyle}>Recent Swaps</h2>
            {swaps.length === 0 ? <p className="mt-2 text-sm text-neutral-500">No swaps yet.</p> : swaps.map((w) => (
              <div key={w.id} className={`mt-2 flex items-center justify-between border-b pb-2 last:border-0 ${rowBorder}`}>
                <span className="text-sm">{w.customer_name} • {w.old_phone} • {w.status}</span>
                <span className="text-sm font-medium">₦{Number(w.balance).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {lowStock.length > 0 && (
          <div className={`mt-4 rounded-xl border p-4 ${card}`}>
            <h2 className="font-medium text-red-600" style={headingStyle}>Low Stock</h2>
            {lowStock.map((p) => (<p key={p.id} className="mt-1 text-sm">{p.brand} {p.model} — Qty: {p.qty} — {p.condition}</p>))}
          </div>
        )}
      </div>
    </div>
  );
}