'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { uploadPhonePhoto } from '@/lib/upload';
import { Camera, X, Save, Loader2 } from 'lucide-react';

type BuyForm = {
  brand: string;
  model: string;
  storage: string;
  ram: string;
  color: string;
  condition: string;
  imei: string;
  cost_price: string;
  selling_price: string;
  qty: string;
  seller_name: string;
  seller_phone: string;
};

export default function BuyPage() {
  const router = useRouter();
  const [form, setForm] = useState<BuyForm>({
    brand: '',
    model: '',
    storage: '',
    ram: '',
    color: '',
    condition: 'UK Used',
    imei: '',
    cost_price: '',
    selling_price: '',
    qty: '1',
    seller_name: '',
    seller_phone: '',
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(key: keyof BuyForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Only photo files allowed (JPG, PNG, WEBP).'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Photo too large. Max 5MB.'); return; }
    setError('');
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleBuy(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setError('Please login first'); setLoading(false); return; }

    const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
    if (profileErr) { setError('Profile error: ' + profileErr.message); setLoading(false); return; }
    if (!profile?.shop_id) { setError('Shop not found. Please signup again.'); setLoading(false); return; }

    const cost = Number(form.cost_price);
    const sell = Number(form.selling_price);
    const qty = Number(form.qty) || 1;
    if (!cost || cost <= 0) { setError('Enter a valid Buy Price.'); setLoading(false); return; }
    if (!sell || sell <= 0) { setError('Enter a valid Sell Price.'); setLoading(false); return; }
    if (qty < 1) { setError('Qty must be at least 1.'); setLoading(false); return; }

    // FIXED: Uses lib/upload.ts — validates type + 5MB, sanitizes name, throws clear error
    let image_url: string | null = null;
    if (photo) {
      try {
        image_url = await uploadPhonePhoto(photo, profile.shop_id as string, 'phone');
      } catch (e: any) {
        setError(e.message); setLoading(false); return;
      }
    }

    const { error } = await supabase.from('phones').insert([
      {
        shop_id: profile.shop_id,
        brand: form.brand.trim(),
        model: form.model.trim(),
        storage: form.storage.trim() || null,
        ram: form.ram.trim() || null,
        color: form.color.trim() || null,
        condition: form.condition,
        imei: form.imei.trim() || null,
        cost_price: cost,
        selling_price: sell,
        qty,
        seller_name: form.seller_name.trim() || null,
        seller_phone: form.seller_phone.trim() || null,
        image_url,
        status: 'in_stock',
      },
    ]);

    if (error) { setError(error.message); setLoading(false); return; }
    router.replace('/inventory');
  }

  const inputCls = 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1 block text-sm font-medium text-black';

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Buy Phone</h1>
      <p className="mt-1 text-sm text-neutral-500">Record a phone you bought from a customer.</p>

      <form onSubmit={handleBuy} className="mt-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <div>
          <label className={labelCls}>Phone Photo</label>
          <div className="flex items-start gap-4">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
              {photoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoPreview} alt="Phone preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-1 px-2 text-center"><Camera className="h-5 w-5 text-neutral-400" /><p className="text-xs text-neutral-400">No photo yet</p></div>
              )}
            </div>
            <div className="flex-1">
              <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black" />
              <p className="mt-2 text-xs text-neutral-500">On phone: opens camera. On PC: opens file picker. Max 5MB.</p>
              {photo && (
                <button type="button" onClick={() => { setPhoto(null); setPhotoPreview(''); }} className="mt-2 flex items-center gap-1 text-sm font-medium text-red-600">
                  <X className="h-4 w-4" /> Remove photo
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelCls}>Brand *</label><input required value={form.brand} onChange={(e) => update('brand', e.target.value)} className={inputCls} placeholder="iPhone / 【entity-Samsung¦canonical_name=Samsung】" /></div>
          <div><label className={labelCls}>Model *</label><input required value={form.model} onChange={(e) => update('model', e.target.value)} className={inputCls} placeholder="iPhone 13" /></div>
          <div><label className={labelCls}>Storage</label><input value={form.storage} onChange={(e) => update('storage', e.target.value)} className={inputCls} placeholder="128GB" /></div>
          <div><label className={labelCls}>RAM</label><input value={form.ram} onChange={(e) => update('ram', e.target.value)} className={inputCls} placeholder="8GB" /></div>
          <div><label className={labelCls}>Color</label><input value={form.color} onChange={(e) => update('color', e.target.value)} className={inputCls} placeholder="Black" /></div>
          <div><label className={labelCls}>Qty *</label><input required type="number" min="1" value={form.qty} onChange={(e) => update('qty', e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Condition *</label><select value={form.condition} onChange={(e) => update('condition', e.target.value)} className={inputCls}><option>New</option><option>Fairly Used</option><option>UK Used</option></select></div>
          <div><label className={labelCls}>IMEI (optional)</label><input value={form.imei} onChange={(e) => update('imei', e.target.value)} className={inputCls} placeholder="354..." /></div>
          <div><label className={labelCls}>Seller Name</label><input value={form.seller_name} onChange={(e) => update('seller_name', e.target.value)} className={inputCls} placeholder="Customer name" /></div>
          <div><label className={labelCls}>Seller Phone</label><input value={form.seller_phone} onChange={(e) => update('seller_phone', e.target.value)} className={inputCls} placeholder="080..." /></div>
          <div><label className={labelCls}>Buy Price (₦) *</label><input required type="number" min="1" value={form.cost_price} onChange={(e) => update('cost_price', e.target.value)} className={inputCls} placeholder="250000" /></div>
          <div><label className={labelCls}>Sell Price (₦) *</label><input required type="number" min="1" value={form.selling_price} onChange={(e) => update('selling_price', e.target.value)} className={inputCls} placeholder="320000" /></div>
        </div>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><Save className="h-4 w-4" /> Save Phone to Inventory</>}
        </button>
      </form>
    </div>
  );
}