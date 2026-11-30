'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, X, Users, Pencil, Power, PowerOff, Trash2, Search, UserCheck, UserX, ShieldCheck, Loader2, RefreshCw, Mail } from 'lucide-react';

type Staff = { id: string; email: string | null; full_name: string | null; role: string | null; shop_id: string | null };
type Invite = { id: string; email: string; full_name: string | null; role: string; status: string };
type StaffForm = { full_name: string; email: string; role: string };

const ACTIVE_ROLES = ['technician', 'apprentice', 'vendor'];

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [shopId, setShopId] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [form, setForm] = useState<StaffForm>({ full_name: '', email: '', role: 'technician' });
  const [editing, setEditing] = useState<Staff | null>(null);
  const [editForm, setEditForm] = useState<StaffForm>({ full_name: '', email: '', role: 'technician' });
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Staff | null>(null);

  async function load() {
    setLoadingList(true);
    setError('');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setLoadingList(false); return; }
    const { data: profile, error: profileErr } = await supabase.from('profiles').select('shop_id, role').eq('id', session.user.id).maybeSingle();
    if (profileErr || !profile?.shop_id) { setError('Shop not found. Please login again.'); setLoadingList(false); return; }
    setShopId(profile.shop_id);

    const [staffRes, inviteRes] = await Promise.all([
      supabase.from('profiles').select('id, email, full_name, role, shop_id').eq('shop_id', profile.shop_id).neq('role', 'super_admin').order('full_name', { ascending: true }).limit(100),
      supabase.from('staff_invites').select('id, email, full_name, role, status').eq('shop_id', profile.shop_id).eq('status', 'pending').order('created_at', { ascending: false }).limit(100),
    ]);
    if (staffRes.error) { setError('Staff error: ' + staffRes.error.message); setLoadingList(false); return; }
    if (inviteRes.error) { setError('Invites error: ' + inviteRes.error.message); setLoadingList(false); return; }
    setStaff((staffRes.data ?? []) as Staff[]);
    setInvites((inviteRes.data ?? []) as Invite[]);
    setLoadingList(false);
  }

  useEffect(() => { load(); }, []);

  function update(key: keyof StaffForm, value: string) {
    setForm((p) => ({ ...p, [key]: value }));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    // FIXED: Creates staff_invites row — no fake profile, no duplicate
    const email = form.email.trim().toLowerCase();
    const name = form.full_name.trim();
    if (!name) { setError('Enter full name.'); setLoading(false); return; }
    if (!email) { setError('Enter email.'); setLoading(false); return; }
    if (!shopId) { setError('Shop not found.'); setLoading(false); return; }

    const already = staff.find((s) => (s.email || '').toLowerCase() === email);
    if (already) { setError(`${email} is already staff in your shop.`); setLoading(false); return; }

    const { data: inserted, error } = await supabase.from('staff_invites').insert([{
      shop_id: shopId,
      email,
      full_name: name,
      role: form.role,
      status: 'pending',
    }]).select('id, email, full_name, role, status').maybeSingle();

    if (error) {
      if (error.message.includes('duplicate') || error.code === '23505') setError(`${email} already invited. Ask them to signup with this email.`);
      else setError(error.message);
      setLoading(false); return;
    }
    if (inserted) setInvites((p) => [inserted as Invite, ...p]);
    setForm({ full_name: '', email: '', role: 'technician' });
    setShowForm(false); setLoading(false);
  }

  async function cancelInvite(id: string) {
    // Invites are NOT staff data — safe to delete. Staff profiles are never deleted.
    const { error } = await supabase.from('staff_invites').delete().eq('id', id);
    if (error) { setError(error.message); return; }
    setInvites((p) => p.filter((x) => x.id !== id));
  }

  function openEdit(s: Staff) {
    setEditing(s);
    setEditForm({ full_name: s.full_name || '', email: s.email || '', role: s.role || 'technician' });
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setError(''); setLoading(true);
    const { error } = await supabase.from('profiles').update({ full_name: editForm.full_name.trim(), role: editForm.role }).eq('id', editing.id);
    if (error) { setError(error.message); setLoading(false); return; }
    setStaff((p) => p.map((x) => x.id === editing.id ? { ...x, full_name: editForm.full_name.trim(), role: editForm.role } : x));
    setEditing(null); setLoading(false);
  }

  async function setActive(s: Staff, active: boolean) {
    setError('');
    const newRole = active ? 'technician' : 'inactive';
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', s.id);
    if (error) { setError(error.message); return; }
    setStaff((p) => p.map((x) => x.id === s.id ? { ...x, role: newRole } : x));
    setConfirmDeactivate(null);
  }

  async function handleRemove() {
    if (!confirmDeactivate) return;
    await setActive(confirmDeactivate, false);
  }

  const isActive = (s: Staff) => ACTIVE_ROLES.includes(s.role || '');
  const filtered = staff.filter((s) => {
    if (filter === 'active' && !isActive(s)) return false;
    if (filter === 'inactive' && isActive(s)) return false;
    if (search && !`${s.full_name || ''} ${s.email || ''}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const filteredInvites = invites.filter((i) => !search || `${i.full_name || ''} ${i.email}`.toLowerCase().includes(search.toLowerCase()));

  const activeCount = staff.filter(isActive).length;
  const inactiveCount = staff.length - activeCount;

  const inputCls = 'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-black outline-none focus:border-green-600 focus:bg-white focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1.5 block text-sm font-medium text-black';

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Staff</h1>
          <p className="mt-1 text-sm text-neutral-500">Who records phones &amp; sales when you are away. {activeCount} active • {inactiveCount} deactivated • {invites.length} pending invites</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-black hover:bg-neutral-50"><RefreshCw className="h-4 w-4" /> Refresh</button>
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700">
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {showForm ? 'Close' : 'Invite Staff'}
          </button>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-black"><ShieldCheck className="h-4 w-4 text-green-600" /> How staff join (correct way)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-neutral-600">
          <li>Invite staff here with their real name + email + role.</li>
          <li>They go to <span className="font-medium text-black">Signup</span> on PhoneHub with that <span className="font-medium text-black">same email</span>.</li>
          <li>They appear in Staff below — tap <span className="font-medium text-green-700">Activate</span> if needed. To stop them, tap <span className="font-medium text-red-600">Deactivate</span>. Their record + phones/sales stay, you can re-activate anytime.</li>
        </ol>
      </div>

      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={handleAdd} className="mb-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
          <h2 className="font-medium text-black" style={{ fontFamily: 'Georgia, serif' }}>Invite Staff</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className={labelCls}>Full Name *</label><input required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} className={inputCls} placeholder="Chidi Okafor" /></div>
            <div><label className={labelCls}>Email * (they signup with this)</label><input type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} className={inputCls} placeholder="chidi@email.com" /></div>
            <div><label className={labelCls}>Role</label><select value={form.role} onChange={(e) => update('role', e.target.value)} className={inputCls}><option value="technician">Technician — can record phones &amp; sales</option><option value="apprentice">Apprentice — can record, learning</option><option value="vendor">Vendor — own sales only</option></select></div>
          </div>
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">{loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Inviting...</> : <>Invite Staff</>}</button>
        </form>
      )}

      {filteredInvites.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-black"><Mail className="h-4 w-4 text-green-600" /> Pending Invites ({filteredInvites.length}) — waiting for them to signup</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredInvites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium text-black">{inv.full_name || 'No name'}</p>
                  <p className="truncate text-sm text-neutral-500">{inv.email}</p>
                  <p className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-xs font-medium capitalize text-neutral-600">{inv.role} • pending</p>
                </div>
                <button onClick={() => cancelInvite(inv.id)} className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50">Cancel</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputCls} pl-10`} placeholder="Search staff by name or email..." />
        </div>
        <div className="flex rounded-xl bg-neutral-100 p-1">
          {(['all', 'active', 'inactive'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-lg px-3 py-2 text-sm font-medium capitalize transition ${filter === f ? 'bg-white text-black shadow-sm' : 'text-neutral-500'}`}>{f}</button>
          ))}
        </div>
      </div>

      {loadingList ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white p-10 text-sm text-neutral-500"><Loader2 className="h-5 w-5 animate-spin text-green-600" /> Loading staff...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-neutral-300" />
          <p className="mt-2 font-medium text-black">No staff yet</p>
          <p className="mt-1 text-sm text-neutral-500">Invite staff above — they signup with that email, then appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const active = isActive(s);
            return (
              <div key={s.id} className="rounded-xl border border-neutral-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black text-sm font-medium text-white">{(s.full_name || s.email || '?').slice(0, 1).toUpperCase()}</div>
                  <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {active ? <UserCheck className="h-3.5 w-3.5" /> : <UserX className="h-3.5 w-3.5" />} {active ? 'Active' : 'Deactivated'}
                  </span>
                </div>
                <p className="mt-3 font-medium text-black" style={{ fontFamily: 'Georgia, serif' }}>{s.full_name || 'No name'}</p>
                <p className="text-sm text-neutral-500">{s.email || '-'}</p>
                <p className="mt-2 inline-block rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium capitalize text-neutral-600">{s.role}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => openEdit(s)} className="flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-black hover:bg-neutral-50"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  {active ? (
                    <button onClick={() => setConfirmDeactivate(s)} className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700"><PowerOff className="h-3.5 w-3.5" /> Deactivate</button>
                  ) : (
                    <button onClick={() => setActive(s, true)} className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700"><Power className="h-3.5 w-3.5" /> Activate</button>
                  )}
                  <button onClick={() => setConfirmDeactivate(s)} className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleEdit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between"><h2 className="font-medium text-black" style={{ fontFamily: 'Georgia, serif' }}>Edit Staff</h2><button type="button" onClick={() => setEditing(null)} className="text-neutral-400 hover:text-black"><X className="h-5 w-5" /></button></div>
            <div><label className={labelCls}>Full Name</label><input required value={editForm.full_name} onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))} className={inputCls} /></div>
            <div><label className={labelCls}>Email (cannot change — tied to login)</label><input type="email" disabled value={editForm.email} className={`${inputCls} cursor-not-allowed opacity-60`} /></div>
            <div><label className={labelCls}>Role</label><select value={editForm.role} onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))} className={inputCls}><option value="technician">Technician</option><option value="apprentice">Apprentice</option><option value="vendor">Vendor</option><option value="inactive">Inactive — deactivated</option></select></div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
            <div className="flex gap-2"><button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium">Cancel</button><button type="submit" disabled={loading} className="flex-1 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">{loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : 'Save changes'}</button></div>
          </form>
        </div>
      )}

      {confirmDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <p className="font-medium text-black">Deactivate {confirmDeactivate.full_name || confirmDeactivate.email}?</p>
            <p className="mt-1 text-sm text-neutral-500">They will no longer see your shop. Their record + all their phones/sales stay in your shop. You can re-activate anytime.</p>
            <div className="mt-5 flex gap-2"><button onClick={() => setConfirmDeactivate(null)} className="flex-1 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium">Cancel</button><button onClick={handleRemove} className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700">Deactivate</button></div>
          </div>
        </div>
      )}
    </div>
  );
}