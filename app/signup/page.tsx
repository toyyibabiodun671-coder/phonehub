'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Smartphone, ShieldCheck, Repeat, Receipt, Eye, EyeOff, Loader2, ArrowRight, MailCheck } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [shopName, setShopName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { shop_name: shopName.trim() } } });
    if (error) { setError(error.message); setLoading(false); return; }
    setLoading(false);
    setStep('otp');
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.verifyOtp({ email: cleanEmail, token: otp.trim(), type: 'signup' });
    if (error || !data.user) { setError(error?.message || 'Invalid code'); setLoading(false); return; }

    // FIXED: Check invite FIRST — before creating a new shop
    const { data: invite } = await supabase
      .from('staff_invites')
      .select('id, shop_id, role, full_name')
      .eq('email', cleanEmail)
      .eq('status', 'pending')
      .maybeSingle();

    if (invite) {
      // JOIN invited shop — do NOT create a new shop
      const { error: profileError } = await supabase.from('profiles').insert([{
        id: data.user.id,
        email: cleanEmail,
        full_name: invite.full_name || '',
        shop_id: invite.shop_id,
        role: invite.role,
      }]);
      if (profileError) { setError(profileError.message); setLoading(false); return; }

      // Mark invite accepted — leaves Pending Invites
      await supabase.from('staff_invites').update({ status: 'accepted' }).eq('id', invite.id);

      router.replace('/dashboard');
      return;
    }

    // NO INVITE — normal flow: Create Shop + Profile only AFTER OTP is confirmed
    if (!shopName.trim()) { setError('Enter shop name.'); setLoading(false); return; }
    const { data: shop, error: shopError } = await supabase.from('shops').insert([{ shop_name: shopName.trim(), plan: 'FREE' }]).select('id').single();
    if (shopError || !shop) { setError(shopError?.message || 'Could not create shop'); setLoading(false); return; }
    const { error: profileError } = await supabase.from('profiles').insert([{ id: data.user.id, email: cleanEmail, shop_id: shop.id, role: 'vendor' }]);
    if (profileError) { setError(profileError.message); setLoading(false); return; }

    // FAST: no router.refresh() — that was forcing a full reload
    router.replace('/dashboard');
  }

  async function resendOtp() {
    setError('');
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    if (error) setError(error.message);
  }

  const inputCls = 'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-black outline-none transition focus:border-green-600 focus:bg-white focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1.5 block text-sm font-medium text-black';

  return (
    <div className="flex min-h-screen bg-white">
      {/* LEFT — FIXED: PhoneHub, not Eminent Phones */}
      <div className="relative hidden w-[52%] flex-col justify-between overflow-hidden bg-black p-10 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-green-600/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-green-600/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600"><Smartphone className="h-6 w-6 text-white" /></div>
          <div><p className="text-xl font-semibold text-green-500" style={{ fontFamily: 'Georgia, serif' }}>PhoneHub</p><p className="text-xs text-neutral-400">Buy, Sell & Swap Phones</p></div>
        </div>
        <div className="relative">
          <h1 className="max-w-md text-4xl font-semibold leading-tight" style={{ fontFamily: 'Georgia, serif' }}>Create your shop in 2 minutes.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400">We verify your email with a code, so only you can open your shop.</p>
          <div className="mt-10 space-y-4">
            {[{ icon: Smartphone, title: 'Inventory with photos', sub: 'Every phone saved with photo + IMEI' }, { icon: Repeat, title: 'Swap with old-phone proof', sub: 'Old phone photo protects you from disputes' }, { icon: Receipt, title: 'Receipts in seconds', sub: 'Send a clean receipt after every sale' }].map((f) => (
              <div key={f.title} className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10"><f.icon className="h-5 w-5 text-green-500" /></div><div><p className="text-sm font-medium">{f.title}</p><p className="text-xs text-neutral-400">{f.sub}</p></div></div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-neutral-400"><ShieldCheck className="h-4 w-4 text-green-500" /> Verified by email OTP — no fake shops.</div>
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600"><Smartphone className="h-5 w-5 text-white" /></div><p className="text-lg font-semibold text-green-600" style={{ fontFamily: 'Georgia, serif' }}>PhoneHub</p></div>

          {step === 'details' ? (
            <>
              <h2 className="text-3xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Create your free shop</h2>
              <p className="mt-2 text-sm text-neutral-500">Buy, sell & swap phones. Free for now. <span className="text-black">Invited staff? Leave Shop Name empty — you will join your shop.</span></p>
              <form onSubmit={handleSignup} className="mt-8 space-y-5">
                <div><label className={labelCls}>Shop Name <span className="font-normal text-neutral-400">(skip if you were invited)</span></label><input value={shopName} onChange={(e) => setShopName(e.target.value)} className={inputCls} placeholder="Your shop name — e.g. Eminent Phones" /></div>
                <div><label className={labelCls}>Email</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@shop.com" autoComplete="email" /></div>
                <div><label className={labelCls}>Password</label><div className="relative"><input type={showPassword ? 'text' : 'password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-11`} placeholder="••••••••" autoComplete="new-password" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black">{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div></div>
                {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending code...</> : <>Create free shop <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100"><MailCheck className="h-6 w-6 text-green-600" /></div>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Check your email</h2>
              <p className="mt-2 text-sm text-neutral-500">We sent a 6-digit code to <span className="font-medium text-black">{email}</span>. Enter it to confirm your shop.</p>
              <form onSubmit={handleVerifyOtp} className="mt-8 space-y-5">
                <div><label className={labelCls}>6-digit code</label><input required inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className={`${inputCls} text-center text-xl font-medium tracking-[0.5em]`} placeholder="••••••" autoFocus /></div>
                {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Verifying...</> : <>Verify & Create Shop</>}
                </button>
                <button type="button" onClick={resendOtp} className="w-full text-center text-sm font-medium text-green-600 hover:text-green-700">Resend code</button>
                <button type="button" onClick={() => setStep('details')} className="w-full text-center text-sm text-neutral-500">Use a different email</button>
              </form>
            </>
          )}
          <p className="mt-6 text-center text-sm text-neutral-500">Already have a shop? <Link href="/login" className="font-medium text-green-600">Login</Link></p>
        </div>
      </div>
    </div>
  );
}