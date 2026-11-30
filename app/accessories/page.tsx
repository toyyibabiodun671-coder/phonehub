'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, X, Package, Loader2, Search } from 'lucide-react';

type Accessory = { id: string; name: string; category: string | null; cost_price: number | null; selling_price: number | null; qty: number | null };
type AccessoryForm = { name: string; category: string; cost_price: string; selling_price: string; qty: string };

const CATEGORIES = ['Charger', 'Earphone', 'Case / Cover', 'Screen Guard', 'Power Bank', 'Memory Card', 'Other'];

export default function AccessoriesPage() {
  const [items, setItems] = useState<Accessory[]>([]);
  const [form, setForm] = useState<AccessoryForm>({ name: '', category: 'Charger', cost_price: '', selling_price: '', qty: '1' });
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    async function fetchItems() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setLoadingList(false); return; }
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
      if (profileErr || !profile?.shop_id) { setError('Shop not found. Please login again.'); setLoadingList(false); return; }
      const { data, error: listErr } = await supabase.from('accessories').select('id, name, category, cost_price, selling_price, qty').eq('shop_id', profile.shop_id).order('created_at', { ascending: false }).limit(100);
      if (listErr) { setError('Accessories error: ' + listErr.message); setLoadingList(false); return; }
      setItems((data ?? []) as Accessory[]);
      setLoadingList(false);
    }
    fetchItems();
  }, []);

  function update(key: keyof AccessoryForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setError('Please login first'); setLoading(false); return; }
    const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
    if (profileErr || !profile?.shop_id) { setError('Shop not found'); setLoading(false); return; }

    // FIXED: Validate prices + qty before insert — old code inserted 0 / NaN
    const cost = Number(form.cost_price);
    const sell = Number(form.selling_price);
    const qty = Number(form.qty) || 0;
    if (!form.name.trim()) { setError('Enter accessory name.'); setLoading(false); return; }
    if (!cost || cost <= 0) { setError('Enter a valid Buy Price.'); setLoading(false); return; }
    if (!sell || sell <= 0) { setError('Enter a valid Sell Price.'); setLoading(false); return; }
    if (qty < 1) { setError('Qty must be at least 1.'); setLoading(false); return; }

    const { data: inserted, error } = await supabase.from('accessories').insert([{
      shop_id: profile.shop_id,
      name: form.name.trim(),
      category: form.category,
      cost_price: cost,
      selling_price: sell,
      qty,
    }]).select('id, name, category, cost_price, selling_price, qty').maybeSingle();

    if (error) { setError(error.message); setLoading(false); return; }
    if (inserted) setItems((prev) => [inserted as Accessory, ...prev]);
    setForm({ name: '', category: 'Charger', cost_price: '', selling_price: '', qty: '1' });
    setShowForm(false);
    setLoading(false);
  }

  const filtered = items.filter((i) => `${i.name} ${i.category || ''}`.toLowerCase().includes(search.toLowerCase()));
  const totalQty = items.reduce((s, i) => s + (i.qty || 0), 0);
  const stockValue = items.reduce((s, i) => s + ((i.qty || 0) * (Number(i.selling_price) || 0)), 0);

  const inputCls = 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1 block text-sm font-medium text-black';

  if (loadingList) {
    return (
      <div className="flex min-h- items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-5 w-5 animate-spin text-green-600" /> Loading Accessories...
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Accessories</h1>
          <p className="mt-1 text-sm text-neutral-500">{filtered.length} showing • {items.length} items • {totalQty} in stock • Value ₦{stockValue.toLocaleString()}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700">
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {showForm ? 'Close' : 'Add Accessory'}
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search accessories..." className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
      </div>

      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={handleAdd} className="mb-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls}>Name *</label><input required value={form.name} onChange={(e) => update('name', e.target.value)} className={inputCls} placeholder="iPhone Charger 20W" /></div>
            <div><label className={labelCls}>Category</label><select value={form.category} onChange={(e) => update('category', e.target.value)} className={inputCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className={labelCls}>Buy Price (₦) *</label><input required type="number" min="1" value={form.cost_price} onChange={(e) => update('cost_price', e.target.value)} className={inputCls} placeholder="5000" /></div>
            <div><label className={labelCls}>Sell Price (₦) *</label><input required type="number" min="1" value={form.selling_price} onChange={(e) => update('selling_price', e.target.value)} className={inputCls} placeholder="8000" /></div>
            <div><label className={labelCls}>Quantity *</label><input required type="number" min="1" value={form.qty} onChange={(e) => update('qty', e.target.value)} className={inputCls} placeholder="10" /></div>
          </div>
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <>Save Accessory</>}
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
          <Package className="mx-auto h-8 w-8 text-neutral-300" />
          <p className="mt-2 font-medium text-black">No accessories found</p>
          <p className="mt-1 text-sm text-neutral-500">{search ? 'Try a different search.' : 'Add chargers, cases, earphones to sell daily.'}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div key={item.id} className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-black" style={{ fontFamily: 'Georgia, serif' }}>{item.name}</p>
                {(item.qty ?? 0) === 0 && (<span className="shrink-0 rounded-full bg-red-50 px-2 py-1 text- font-medium text-red-600">Out of Stock</span>)}
              </div>
              <p className="mt-1 text-sm text-neutral-500">{item.category || ''} • Qty: {item.qty ?? 0}</p>
              <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                <p className="text-base font-semibold text-green-600">₦{Number(item.selling_price || 0).toLocaleString()}</p>
                <p className="text-xs text-neutral-400">Buy: ₦{Number(item.cost_price || 0).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}