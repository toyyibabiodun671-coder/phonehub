'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { uploadPhonePhoto } from '@/lib/upload';
import { Camera, X, Repeat, Loader2, Package } from 'lucide-react';

type Phone = { id: string; brand: string; model: string; storage: string | null; selling_price: number | null; image_url: string | null };

type SwapForm = { old_brand: string; old_model: string; old_storage: string; old_condition: string; old_imei: string; old_value: string; cash_added: string; customer_name: string; customer_phone: string };

export default function SwapPage() {
  const router = useRouter();
  const [stock, setStock] = useState<Phone[]>([]);
  const [newPhoneId, setNewPhoneId] = useState('');
  const [form, setForm] = useState<SwapForm>({ old_brand: '', old_model: '', old_storage: '', old_condition: 'UK Used', old_imei: '', old_value: '', cash_added: '', customer_name: '', customer_phone: '' });
  const [oldPhoto, setOldPhoto] = useState<File | null>(null);
  const [oldPreview, setOldPreview] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStock, setLoadingStock] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setLoadingStock(false); return; }
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
      if (profileErr || !profile?.shop_id) { setError('Shop not found. Please login again.'); setLoadingStock(false); return; }
      const { data, error: stockErr } = await supabase.from('phones').select('id, brand, model, storage, selling_price, image_url').eq('shop_id', profile.shop_id).eq('status', 'in_stock').order('created_at', { ascending: false }).limit(100);
      if (stockErr) { setError('Stock error: ' + stockErr.message); setLoadingStock(false); return; }
      setStock((data ?? []) as Phone[]);
      setLoadingStock(false);
    }
    load();
  }, []);

  function update(key: keyof SwapForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Only photo files allowed (JPG, PNG, WEBP).'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Photo too large. Max 5MB.'); return; }
    setError('');
    setOldPhoto(file);
    setOldPreview(URL.createObjectURL(file));
  }

  const selectedNew = stock.find((p) => p.id === newPhoneId);
  const newPrice = Number(selectedNew?.selling_price || 0);
  const oldValue = Number(form.old_value || 0);
  const cashAdded = Number(form.cash_added || 0);
  const balance = Math.max(0, newPrice - oldValue - cashAdded);

  async function handleSwap(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setError('Please login first'); setLoading(false); return; }
    if (!selectedNew) { setError('Select new phone first'); setLoading(false); return; }

    const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
    if (profileErr || !profile?.shop_id) { setError('Shop not found'); setLoading(false); return; }

    if (!oldValue || oldValue <= 0) { setError('Enter a valid Old Phone Value.'); setLoading(false); return; }
    if (cashAdded < 0) { setError('Cash Added cannot be negative.'); setLoading(false); return; }
    if (!oldPhoto) { setError('Old phone photo is required — it protects you if customer complains later.'); setLoading(false); return; }

    // FIXED: Uses lib/upload.ts
    let old_image_url: string | null = null;
    if (oldPhoto) {
      try {
        old_image_url = await uploadPhonePhoto(oldPhoto, profile.shop_id as string, 'swap');
      } catch (e: any) {
        setError(e.message); setLoading(false); return;
      }
    }

    const oldPhoneLabel = `${form.old_brand.trim()} ${form.old_model.trim()} ${form.old_storage.trim() ? `(${form.old_storage.trim()})` : ''}`.trim();

    const { error: swapError } = await supabase.from('swaps').insert([{
      shop_id: profile.shop_id,
      old_brand: form.old_brand.trim(),
      old_model: form.old_model.trim(),
      old_phone: oldPhoneLabel,
      old_value: oldValue,
      new_phone_id: selectedNew.id,
      new_price: newPrice,
      balance,
      cash_added: cashAdded,
      old_image_url,
      customer_name: form.customer_name.trim() || null,
      customer_phone: form.customer_phone.trim() || null,
      status: 'completed',
    }]);

    if (swapError) { setError(swapError.message); setLoading(false); return; }

    const { error: soldErr } = await supabase.from('phones').update({ status: 'sold' }).eq('id', selectedNew.id).eq('shop_id', profile.shop_id);
    if (soldErr) { setError('Swap saved, but new phone status failed: ' + soldErr.message); setLoading(false); return; }

    const { error: oldPhoneErr } = await supabase.from('phones').insert([{
      shop_id: profile.shop_id,
      brand: form.old_brand.trim(),
      model: form.old_model.trim(),
      storage: form.old_storage.trim() || null,
      condition: form.old_condition,
      imei: form.old_imei.trim() || null,
      image_url: old_image_url,
      cost_price: oldValue,
      selling_price: oldValue,
      qty: 1,
      status: 'in_stock',
    }]);

    if (oldPhoneErr) { setError('Swap saved, but old phone not added to stock: ' + oldPhoneErr.message); setLoading(false); return; }

    router.replace('/transactions');
  }

  const inputCls = 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1 block text-sm font-medium text-black';

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Swap Phone</h1>
      <p className="mt-1 text-sm text-neutral-500">Old phone + cash → New phone from stock.</p>

      <form onSubmit={handleSwap} className="mt-6 space-y-6">
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <h2 className="font-medium text-black" style={{ fontFamily: 'Georgia, serif' }}>1. New Phone (from your stock)</h2>
          <div className="mt-4">
            <label className={labelCls}>Select New Phone *</label>
            <select required value={newPhoneId} onChange={(e) => setNewPhoneId(e.target.value)} className={inputCls} disabled={loadingStock}>
              <option value="">{loadingStock ? 'Loading stock...' : stock.length === 0 ? 'No phones in stock — buy one first' : '-- Select phone --'}</option>
              {stock.map((p) => (<option key={p.id} value={p.id}>{p.brand} {p.model} - ₦{Number(p.selling_price || 0).toLocaleString()}</option>))}
            </select>
          </div>
          {selectedNew && (
            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                {selectedNew.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selectedNew.image_url} alt="New phone" className="h-full w-full object-cover" />
                ) : (<span className="text-sm text-neutral-400">No photo</span>)}
              </div>
              <div><p className="font-medium text-black">{selectedNew.brand} {selectedNew.model}</p><p className="text-sm text-neutral-500">Price: ₦{Number(selectedNew.selling_price || 0).toLocaleString()}</p></div>
            </div>
          )}
          {!loadingStock && stock.length === 0 && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-700"><Package className="h-4 w-4" /> No phones in stock. Go to Buy first.</p>
          )}
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <h2 className="font-medium text-black" style={{ fontFamily: 'Georgia, serif' }}>2. Old Phone (customer brings)</h2>
          <div className="mt-4">
            <label className={labelCls}>Old Phone Photo *</label>
            <div className="flex items-start gap-4">
              <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                {oldPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={oldPreview} alt="Old phone" className="h-full w-full object-cover" />
                ) : (<div className="flex flex-col items-center gap-1 px-2 text-center"><Camera className="h-5 w-5 text-neutral-400" /><p className="text-xs text-neutral-400">No photo yet</p></div>)}
              </div>
              <div className="flex-1">
                <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black" />
                <p className="mt-2 text-xs text-neutral-500">Capture old phone front + condition. This protects you if customer complains later. Max 5MB.</p>
                {oldPhoto && <button type="button" onClick={() => { setOldPhoto(null); setOldPreview(''); }} className="mt-2 flex items-center gap-1 text-sm font-medium text-red-600"><X className="h-4 w-4" /> Remove photo</button>}
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls}>Old Brand *</label><input required value={form.old_brand} onChange={(e) => update('old_brand', e.target.value)} className={inputCls} placeholder="iPhone" /></div>
            <div><label className={labelCls}>Old Model *</label><input required value={form.old_model} onChange={(e) => update('old_model', e.target.value)} className={inputCls} placeholder="iPhone 11" /></div>
            <div><label className={labelCls}>Old Storage</label><input value={form.old_storage} onChange={(e) => update('old_storage', e.target.value)} className={inputCls} placeholder="64GB" /></div>
            <div><label className={labelCls}>Old Condition</label><select value={form.old_condition} onChange={(e) => update('old_condition', e.target.value)} className={inputCls}><option>New</option><option>Fairly Used</option><option>UK Used</option></select></div>
            <div><label className={labelCls}>Old IMEI</label><input value={form.old_imei} onChange={(e) => update('old_imei', e.target.value)} className={inputCls} placeholder="354..." /></div>
            <div><label className={labelCls}>Old Phone Value (₦) *</label><input required type="number" min="1" value={form.old_value} onChange={(e) => update('old_value', e.target.value)} className={inputCls} placeholder="100000" /></div>
            <div><label className={labelCls}>Cash Added (₦) *</label><input required type="number" min="0" value={form.cash_added} onChange={(e) => update('cash_added', e.target.value)} className={inputCls} placeholder="50000" /></div>
            <div><label className={labelCls}>Balance to Pay</label><div className="rounded-xl bg-neutral-50 px-3 py-2.5 text-sm font-medium">₦{balance.toLocaleString()}</div></div>
            <div><label className={labelCls}>Customer Name</label><input value={form.customer_name} onChange={(e) => update('customer_name', e.target.value)} className={inputCls} placeholder="Customer name" /></div>
            <div><label className={labelCls}>Customer Phone</label><input value={form.customer_phone} onChange={(e) => update('customer_phone', e.target.value)} className={inputCls} placeholder="080..." /></div>
          </div>
        </div>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading || stock.length === 0} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Completing swap...</> : <><Repeat className="h-4 w-4" /> Complete Swap</>}
        </button>
      </form>
    </div>
  );
}