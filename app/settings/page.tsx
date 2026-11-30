'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import LogoutButton from '@/components/LogoutButton';
import { User, Store, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function SettingsPage() {
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  const [plan, setPlan] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'ok' | 'err'>('ok');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { window.location.href = '/login'; return; }
      setEmail(session.user.email || '');
      // FIXED: Error handling — old code silently showed empty on RLS error
      const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id, role').eq('id', session.user.id).maybeSingle();
      if (profileErr) { setLoadError('Profile error: ' + profileErr.message); setLoading(false); return; }
      if (profile?.role) setRole(profile.role);
      if (profile?.shop_id) {
        const { data: shop, error: shopErr } = await supabase.from('shops').select('shop_name, plan').eq('id', profile.shop_id).maybeSingle();
        if (shopErr) { setLoadError('Shop error: ' + shopErr.message); setLoading(false); return; }
        if (shop) { setShopName(shop.shop_name || ''); setPlan(shop.plan || 'FREE'); }
      } else {
        setLoadError('No shop linked to this account.');
      }
      setLoading(false);
    }
    load();
  }, []);

  function showMsg(text: string, type: 'ok' | 'err') {
    setMsg(text);
    setMsgType(type);
  }

  async function saveShopName(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setMsg(''); setSaving(true);
    // FIXED: Validate before update — old code saved empty shop name
    if (!shopName.trim()) { showMsg('Shop name cannot be empty.', 'err'); setSaving(false); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { showMsg('Please login first.', 'err'); setSaving(false); return; }
    const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id').eq('id', session.user.id).maybeSingle();
    if (profileErr || !profile?.shop_id) { showMsg('No shop linked.', 'err'); setSaving(false); return; }
    const { error } = await supabase.from('shops').update({ shop_name: shopName.trim() }).eq('id', profile.shop_id);
    if (error) showMsg(error.message, 'err');
    else showMsg('Shop name saved.', 'ok');
    setSaving(false);
  }

  async function sendResetEmail() {
    setMsg('');
    if (!email) { showMsg('No email on this account.', 'err'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/login' });
    if (error) showMsg(error.message, 'err');
    else showMsg('Password reset email sent. Check your inbox (and Spam).', 'ok');
  }

  if (loading) {
    return (
      <div className="flex min-h- items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-6 w-6 animate-spin text-green-600" /> Loading Settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-black" style={{ fontFamily: 'Georgia, serif' }}>Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">Your account and shop.</p>
      </div>

      {loadError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" /> {loadError}
        </p>
      )}

      <div className="rounded-xl border border-neutral-200 bg-white p-5">
        <div className="flex items-center gap-2"><User className="h-5 w-5 text-green-600" /><h2 className="font-medium text-black">Account</h2></div>
        <p className="mt-3 text-sm text-neutral-600">Email: <span className="font-medium text-black">{email || '—'}</span></p>
        <p className="mt-1 text-sm text-neutral-600">Role: <span className="font-medium text-black">{role || '—'}</span></p>
        <button type="button" onClick={sendResetEmail} className="mt-4 rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-medium text-black hover:bg-neutral-50">Send password reset email</button>
      </div>

      <form onSubmit={saveShopName} className="rounded-xl border border-neutral-200 bg-white p-5">
        <div className="flex items-center gap-2"><Store className="h-5 w-5 text-green-600" /><h2 className="font-medium text-black">Shop</h2></div>
        <label className="mt-4 block text-sm font-medium text-black">Shop Name</label>
        <input value={shopName} onChange={(e) => setShopName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-black outline-none focus:border-green-600 focus:bg-white" placeholder="Eminent Phones" />
        <p className="mt-2 text-xs text-neutral-500">Plan: {plan || 'FREE'} • PhoneHub</p>
        <button type="submit" disabled={saving} className="mt-4 flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <>Save shop name</>}
        </button>
      </form>

      {msg && (
        <p className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${msgType === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
          {msgType === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg}
        </p>
      )}

      <div className="rounded-xl border border-red-200 bg-white p-5">
        <h2 className="font-medium text-red-600">Danger</h2>
        <p className="mt-1 text-sm text-neutral-500">Logout from this device.</p>
        <div className="mt-4"><LogoutButton /></div>
      </div>
    </div>
  );
}