'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, X, Users, Loader2, Search } from 'lucide-react';

type Customer = { id: string; name: string; phone: string | null; email: string | null; address: string | null; note: string | null };
type CustomerForm = { name: string; phone: string; email: string; address: string; note: string };

export default function CustomersPage() {
  const [items, setItems] = useState<Customer[]>([]);
  const [form, setForm] = useState<CustomerForm>({ name: '', phone: '', email: '', address: '', note: '' });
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
      const { data, error: listErr } = await supabase.from('customers').select('id, name, phone, email, address, note').eq('shop_id', profile.shop_id).order('name', { ascending: true }).limit(100);
      if (listErr) { setError('Customers error: ' + listErr.message); setLoadingList(false); return; }
      setItems((data ?? []) as Customer[]);
      setLoadingList(false);
    }
    fetchItems();
  }, []);

  function update(key: keyof CustomerForm, value: string) {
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

    // FIXED: Validate + trim before insert — old code saved spaces as names, and empty email as ''
    if (!form.name.trim()) { setError('Enter customer name.'); setLoading(false); return; }
    if (!form.phone.trim()) { setError('Enter customer phone.'); setLoading(false); return; }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setError('Enter a valid email or leave it empty.'); setLoading(false); return; }

    const { data: inserted, error } = await supabase.from('customers').insert([{
      shop_id: profile.shop_id,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      address: form.address.trim() || null,
      note: form.note.trim() || null,
    }]).select('id, name, phone, email, address, note').maybeSingle();

    if (error) { setError(error.message); setLoading(false); return; }
    if (inserted) setItems((prev) => [inserted as Customer, ...prev].sort((a, b) => a.name.localeCompare(b.name)));
    setForm({ name: '', phone: '', email: '', address: '', note: '' });
    setShowForm(false);
    setLoading(false);
  }

  const filtered = items.filter((c) => `${c.name} ${c.phone || ''} ${c.email || ''} ${c.address || ''}`.toLowerCase().includes(search.toLowerCase()));

  const inputCls = 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1 block text-sm font-medium text-black';

  if (loadingList) {
    return (
      <div className="flex min-h- items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-5 w-5 animate-spin text-green-600" /> Loading Customers...
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Customers</h1>
          <p className="mt-1 text-sm text-neutral-500">{filtered.length} showing • {items.length} customer(s) in your shop</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700">
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {showForm ? 'Close' : 'Add Customer'}
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone, email..." className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
      </div>

      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={handleAdd} className="mb-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls}>Full Name *</label><input required value={form.name} onChange={(e) => update('name', e.target.value)} className={inputCls} placeholder="Tunde Ade" /></div>
            <div><label className={labelCls}>Phone *</label><input required value={form.phone} onChange={(e) => update('phone', e.target.value)} className={inputCls} placeholder="080..." /></div>
            <div><label className={labelCls}>Email (optional)</label><input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className={inputCls} placeholder="tunde@email.com" /></div>
            <div><label className={labelCls}>Address (optional)</label><input value={form.address} onChange={(e) => update('address', e.target.value)} className={inputCls} placeholder="Abuja" /></div>
            <div className="sm:col-span-2"><label className={labelCls}>Note (optional)</label><input value={form.note} onChange={(e) => update('note', e.target.value)} className={inputCls} placeholder="Buys iPhones, prefers UK Used" /></div>
          </div>
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <>Save Customer</>}
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-neutral-300" />
          <p className="mt-2 font-medium text-black">No customers found</p>
          <p className="mt-1 text-sm text-neutral-500">{search ? 'Try a different search.' : 'Add your first customer to keep their contact for repeat sales.'}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w- text-left text-sm">
            <thead className="bg-black text-white"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Phone</th><th className="px-4 py-3 font-medium">Email</th><th className="px-4 py-3 font-medium">Address</th><th className="px-4 py-3 font-medium">Note</th></tr></thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-t border-neutral-100 hover:bg-neutral-50"><td className="px-4 py-3 font-medium text-black">{c.name}</td><td className="px-4 py-3 text-neutral-600">{c.phone || '-'}</td><td className="px-4 py-3 text-neutral-600">{c.email || '-'}</td><td className="px-4 py-3 text-neutral-600">{c.address || '-'}</td><td className="px-4 py-3 text-neutral-600">{c.note || '-'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}