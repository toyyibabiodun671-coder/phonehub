'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ShopName from '@/components/ShopName';
import { Search, Receipt, Loader2, AlertCircle, X } from 'lucide-react';

// FIXED: Removed sell_price — does not exist in sales, sales uses total
type SaleRow = { id: string; customer_name: string | null; customer_phone: string | null; total: number | null; payment_method: string | null; type: string | null; phone_id: string | null; created_at: string };
type SwapRow = { id: string; customer_name: string | null; customer_phone: string | null; old_phone: string | null; old_brand: string | null; old_model: string | null; old_value: number | null; new_price: number | null; balance: number | null; cash_added: number | null; status: string | null; created_at: string };

export default function TransactionsPage() {
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [swaps, setSwaps] = useState<SwapRow[]>([]);
  const [tab, setTab] = useState<'sales' | 'swaps'>('sales');
  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<SaleRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function load() {
      // FIXED: getSession (cookie, instant) — not getUser
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { window.location.href = '/login'; return; }
      // FIXED: maybeSingle — doesn't crash
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
      if (profileErr || !profile?.shop_id) { setErrorMsg('Shop not found. Please login again.'); setLoading(false); return; }
      const shopId = profile.shop_id as string;
      // FIXED: limit 100 + real error handling — was silent on error
      const [saleRes, swapRes] = await Promise.all([
        supabase.from('sales').select('id, customer_name, customer_phone, total, payment_method, type, phone_id, created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(100),
        supabase.from('swaps').select('id, customer_name, customer_phone, old_phone, old_brand, old_model, old_value, new_price, balance, cash_added, status, created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(100),
      ]);
      if (saleRes.error) { setErrorMsg('Sales error: ' + saleRes.error.message); setLoading(false); return; }
      if (swapRes.error) { setErrorMsg('Swaps error: ' + swapRes.error.message); setLoading(false); return; }
      if (saleRes.data) setSales(saleRes.data as SaleRow[]);
      if (swapRes.data) setSwaps(swapRes.data as SwapRow[]);
      setLoading(false);
    }
    load();
  }, []);

  const filteredSales = sales.filter((s) => `${s.customer_name || ''} ${s.customer_phone || ''}`.toLowerCase().includes(search.toLowerCase()));
  const filteredSwaps = swaps.filter((s) => `${s.customer_name || ''} ${s.customer_phone || ''} ${s.old_phone || ''}`.toLowerCase().includes(search.toLowerCase()));
  const totalSales = sales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  const totalSwapBalance = swaps.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-5 w-5 animate-spin text-green-600" /> Loading Transactions...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-black">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <ShopName />
        <h1 className="mt-2 text-2xl font-semibold" style={{ fontFamily: 'Georgia, serif' }}>Transactions</h1>
        <p className="text-sm text-neutral-500">{sales.length} sales • ₦{totalSales.toLocaleString()} total • {swaps.length} swaps • ₦{totalSwapBalance.toLocaleString()} swap balance</p>

        {errorMsg && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button onClick={() => setTab('sales')} className={`rounded-xl px-4 py-2 text-sm font-medium ${tab === 'sales' ? 'bg-green-600 text-white' : 'bg-white text-black border border-neutral-300'}`}>Sales ({sales.length})</button>
          <button onClick={() => setTab('swaps')} className={`rounded-xl px-4 py-2 text-sm font-medium ${tab === 'swaps' ? 'bg-green-600 text-white' : 'bg-white text-black border border-neutral-300'}`}>Swaps ({swaps.length})</button>
        </div>

        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by customer name / phone..." className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
        </div>

        {tab === 'sales' && (
          <div className="mt-4 grid gap-3">
            {filteredSales.length === 0 ? <p className="rounded-xl border border-neutral-200 bg-white p-6 text-center text-sm text-neutral-500">{search ? 'No sales match your search.' : 'No sales yet. Sell a phone to see it here.'}</p> : filteredSales.map((s) => (
              <div key={s.id} className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-medium">{s.customer_name || 'Walk-in Customer'}</p><p className="mt-0.5 text-xs text-neutral-500">{s.customer_phone || 'No phone'} • {s.type || 'sale'} • {s.payment_method || '—'} • {new Date(s.created_at).toLocaleDateString()}</p></div>
                  <p className="shrink-0 text-base font-semibold text-green-600">₦{Number(s.total || 0).toLocaleString()}</p>
                </div>
                <button onClick={() => setSelectedSale(s)} className="mt-3 flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"><Receipt className="h-3.5 w-3.5" /> View Receipt</button>
              </div>
            ))}
          </div>
        )}

        {tab === 'swaps' && (
          <div className="mt-4 grid gap-3">
            {filteredSwaps.length === 0 ? <p className="rounded-xl border border-neutral-200 bg-white p-6 text-center text-sm text-neutral-500">{search ? 'No swaps match your search.' : 'No swaps yet.'}</p> : filteredSwaps.map((w) => (
              <div key={w.id} className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-medium">{w.customer_name || 'Walk-in Customer'}</p><p className="mt-0.5 text-xs text-neutral-500">{w.customer_phone || 'No phone'} • {w.old_brand || ''} {w.old_model || ''} {w.old_phone ? `(${w.old_phone})` : ''} • {w.status || 'completed'}</p></div>
                  <p className="shrink-0 text-base font-semibold text-green-600">Balance ₦{Number(w.balance || 0).toLocaleString()}</p>
                </div>
                <p className="mt-2 text-xs text-neutral-500">Old Value ₦{Number(w.old_value || 0).toLocaleString()} • New Price ₦{Number(w.new_price || 0).toLocaleString()} • Cash Added ₦{Number(w.cash_added || 0).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}

        {selectedSale && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedSale(null)}>
            <div className="w-full max-w-md rounded-xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <ShopName />
                <button onClick={() => setSelectedSale(null)} className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-black"><X className="h-4 w-4" /></button>
              </div>
              <h2 className="mt-2 text-lg font-semibold" style={{ fontFamily: 'Georgia, serif' }}>Receipt</h2>
              <div className="mt-4 space-y-2 text-sm">
                <p>Customer: {selectedSale.customer_name || 'Walk-in Customer'}</p>
                <p>Phone: {selectedSale.customer_phone || '—'}</p>
                <p>Type: {selectedSale.type || 'sale'}</p>
                <p>Payment: {selectedSale.payment_method || '—'}</p>
                <p>Date: {new Date(selectedSale.created_at).toLocaleString()}</p>
                <div className="border-t pt-2 flex justify-between font-semibold"><span>Total</span><span>₦{Number(selectedSale.total || 0).toLocaleString()}</span></div>
              </div>
              <div className="mt-4 flex gap-2">
                <button onClick={() => window.print()} className="flex-1 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700">Print Receipt</button>
                <button onClick={() => setSelectedSale(null)} className="flex-1 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}