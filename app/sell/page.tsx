'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Banknote, CheckCircle2, Loader2, Package } from 'lucide-react';

type Phone = {
  id: string;
  brand: string;
  model: string;
  storage: string | null;
  condition: string | null;
  selling_price: number | null;
  image_url: string | null;
};

type SellForm = {
  customer_name: string;
  customer_phone: string;
  sell_price: string;
  payment_method: string;
};

export default function SellPage() {
  const router = useRouter();
  const [stock, setStock] = useState<Phone[]>([]);
  const [phoneId, setPhoneId] = useState('');
  const [form, setForm] = useState<SellForm>({ customer_name: '', customer_phone: '', sell_price: '', payment_method: 'Cash' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStock, setLoadingStock] = useState(true);

  useEffect(() => {
    async function fetchStock() {
      // FIXED: getSession (cookie, instant) — not getUser
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setLoadingStock(false); return; }
      // FIXED: maybeSingle — doesn't crash
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
      if (profileErr || !profile?.shop_id) { setError('Shop not found. Please login again.'); setLoadingStock(false); return; }
      // FIXED: limit 100 + error handling — was silent on error
      const { data, error: stockErr } = await supabase.from('phones').select('id, brand, model, storage, condition, selling_price, image_url').eq('shop_id', profile.shop_id).eq('status', 'in_stock').order('created_at', { ascending: false }).limit(100);
      if (stockErr) { setError('Stock error: ' + stockErr.message); setLoadingStock(false); return; }
      setStock((data ?? []) as Phone[]);
      setLoadingStock(false);
    }
    fetchStock();
  }, []);

  function update(key: keyof SellForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const selected = stock.find((p) => p.id === phoneId);

  function handleSelectPhone(id: string) {
    setPhoneId(id);
    const phone = stock.find((p) => p.id === id);
    setForm((prev) => ({ ...prev, sell_price: phone ? String(phone.selling_price || '') : '' }));
  }

  async function handleSell(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setError('Please login first'); setLoading(false); return; }
    if (!selected) { setError('Select a phone first'); setLoading(false); return; }

    const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
    if (profileErr || !profile?.shop_id) { setError('Shop not found'); setLoading(false); return; }

    // FIXED: Validate price before insert — old code inserted NaN if empty
    const finalPrice = Number(form.sell_price);
    if (!finalPrice || finalPrice <= 0) { setError('Enter a valid Final Sell Price.'); setLoading(false); return; }

    // FIXED: Only real sales columns — removed sell_price (does not exist, sales uses total)
    const { error: saleError } = await supabase.from('sales').insert([{
      shop_id: profile.shop_id,
      phone_id: selected.id,
      customer_name: form.customer_name.trim() || null,
      customer_phone: form.customer_phone.trim() || null,
      total: finalPrice,
      payment_method: form.payment_method,
      type: 'sale',
    }]);

    if (saleError) { setError(saleError.message); setLoading(false); return; }

    // FIXED: Check phone update error — old code ignored it, phone stayed in_stock after sale
    const { error: phoneError } = await supabase.from('phones').update({ status: 'sold' }).eq('id', selected.id).eq('shop_id', profile.shop_id);
    if (phoneError) { setError('Sale saved, but phone status failed: ' + phoneError.message + ' — please mark it sold in Inventory.'); setLoading(false); return; }

    router.replace('/transactions');
  }

  const inputCls = 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1 block text-sm font-medium text-black';

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Sell Phone</h1>
      <p className="mt-1 text-sm text-neutral-500">Sell a phone from your stock to a customer.</p>

      <form onSubmit={handleSell} className="mt-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <div>
          <label className={labelCls}>Select Phone *</label>
          <select required value={phoneId} onChange={(e) => handleSelectPhone(e.target.value)} className={inputCls} disabled={loadingStock}>
            <option value="">{loadingStock ? 'Loading stock...' : stock.length === 0 ? 'No phones in stock — buy one first' : '-- Select phone from stock --'}</option>
            {stock.map((p) => (
              <option key={p.id} value={p.id}>{p.brand} {p.model} ({p.storage || '-'}) - ₦{Number(p.selling_price || 0).toLocaleString()}</option>
            ))}
          </select>
        </div>

        {selected && (
          <div className="flex items-center gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white">
              {selected.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selected.image_url} alt="Phone" className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm text-neutral-400">No photo</span>
              )}
            </div>
            <div>
              <p className="font-medium text-black">{selected.brand} {selected.model}</p>
              <p className="text-sm text-neutral-500">{selected.condition || ''} • {selected.storage || '-'}</p>
              <p className="text-sm font-medium text-green-600">₦{Number(selected.selling_price || 0).toLocaleString()}</p>
            </div>
          </div>
        )}

        {!loadingStock && stock.length === 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
            <Package className="h-4 w-4 shrink-0" /> No phones in stock. Go to Buy to add one first.
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelCls}>Customer Name</label><input value={form.customer_name} onChange={(e) => update('customer_name', e.target.value)} className={inputCls} placeholder="Buyer name" /></div>
          <div><label className={labelCls}>Customer Phone</label><input value={form.customer_phone} onChange={(e) => update('customer_phone', e.target.value)} className={inputCls} placeholder="080..." /></div>
          <div><label className={labelCls}>Final Sell Price (₦) *</label><input required type="number" min="1" value={form.sell_price} onChange={(e) => update('sell_price', e.target.value)} className={inputCls} placeholder="320000" /></div>
          <div><label className={labelCls}>Payment Method</label><select value={form.payment_method} onChange={(e) => update('payment_method', e.target.value)} className={inputCls}><option>Cash</option><option>Transfer</option><option>POS</option></select></div>
        </div>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading || stock.length === 0} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Completing sale...</> : <><CheckCircle2 className="h-4 w-4" /> Complete Sale</>}
        </button>
      </form>
    </div>
  );
}