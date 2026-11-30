'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Smartphone, ShieldCheck, Repeat, Receipt, Eye, EyeOff, Loader2, ArrowRight, MailCheck, KeyRound, UserX } from 'lucide-react';

type Mode = 'password' | 'otp';

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-green-600" />
      </div>
    }>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deactivated = searchParams.get('reason') === 'deactivated';

  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
    setOtp('');
    setOtpSent(false);
  }

  // FAST LOGIN: 1 call, no extra profile/shop fetch, no router.refresh()
  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setError(error.message); setLoading(false); return; }
    router.replace('/dashboard');
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    if (error) { setError(error.message); setLoading(false); return; }
    setOtpSent(true);
    setLoading(false);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: 'email' });
    if (error) { setError(error.message); setLoading(false); return; }
    router.replace('/dashboard');
  }

  const inputCls = 'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-black outline-none transition focus:border-green-600 focus:bg-white focus:ring-2 focus:ring-green-100';
  const labelCls = 'mb-1.5 block text-sm font-medium text-black';

  return (
    <div className="flex min-h-screen bg-white">
      {/* LEFT — brand, desktop only — FIXED: PhoneHub, not Eminent Phones */}
      <div className="relative hidden w-[52%] flex-col justify-between overflow-hidden bg-black p-10 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-green-600/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-green-600/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600"><Smartphone className="h-6 w-6 text-white" /></div>
          <div>
            <p className="text-xl font-semibold text-green-500" style={{ fontFamily: 'Georgia, serif' }}>PhoneHub</p>
            <p className="text-xs text-neutral-400">Buy, Sell & Swap Phones</p>
          </div>
        </div>
        <div className="relative">
          <h1 className="max-w-md text-4xl font-semibold leading-tight" style={{ fontFamily: 'Georgia, serif' }}>Run your phone shop in one place.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400">Buy, sell, swap and track every phone — with receipts your customers can trust.</p>
          <div className="mt-10 space-y-4">
            {[
              { icon: Smartphone, title: 'Inventory with photos', sub: 'Every phone saved with photo + IMEI' },
              { icon: Repeat, title: 'Swap with old-phone proof', sub: 'Old phone photo protects you from disputes' },
              { icon: Receipt, title: 'Receipts in seconds', sub: 'Send a clean receipt after every sale' },
            ].map((f) => (
              <div key={f.title} className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10"><f.icon className="h-5 w-5 text-green-500" /></div><div><p className="text-sm font-medium">{f.title}</p><p className="text-xs text-neutral-400">{f.sub}</p></div></div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-neutral-400"><ShieldCheck className="h-4 w-4 text-green-500" /> Your shop data stays private to your shop.</div>
      </div>

      {/* RIGHT — form */}
      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600"><Smartphone className="h-5 w-5 text-white" /></div>
            <p className="text-lg font-semibold text-green-600" style={{ fontFamily: 'Georgia, serif' }}>PhoneHub</p>
          </div>

          <h2 className="text-3xl font-semibold tracking-tight text-black" style={{ fontFamily: 'Georgia, serif' }}>Welcome back</h2>
          <p className="mt-2 text-sm text-neutral-500">Login to continue to your shop dashboard.</p>

          {deactivated && (
            <div className="mt-4 flex items-start gap-3 rounded-xl bg-red-50 px-4 py-3">
              <UserX className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p className="text-sm text-red-600">Your account has been deactivated by your shop owner. Contact your owner to reactivate you.</p>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-neutral-100 p-1">
            <button type="button" onClick={() => switchMode('password')} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${mode === 'password' ? 'bg-white text-black shadow-sm' : 'text-neutral-500 hover:text-black'}`}>
              <KeyRound className="h-4 w-4" /> Password
            </button>
            <button type="button" onClick={() => switchMode('otp')} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${mode === 'otp' ? 'bg-white text-black shadow-sm' : 'text-neutral-500 hover:text-black'}`}>
              <MailCheck className="h-4 w-4" /> Email Code
            </button>
          </div>

          {mode === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="mt-6 space-y-5">
              <div><label className={labelCls}>Email</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@shop.com" autoComplete="email" /></div>
              <div><label className={labelCls}>Password</label><div className="relative"><input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-11`} placeholder="••••••••" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black" aria-label="Show password">{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div></div>
              {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-green-700 disabled:opacity-50">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Logging in...</> : <>Login <ArrowRight className="h-4 w-4" /></>}
              </button>
              <p className="text-center text-xs text-neutral-500">On a new phone? Use <button type="button" onClick={() => switchMode('otp')} className="font-medium text-green-600">Email Code</button> instead — no password needed.</p>
            </form>
          ) : !otpSent ? (
            <form onSubmit={handleSendOtp} className="mt-6 space-y-5">
              <div><label className={labelCls}>Email</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@shop.com" autoComplete="email" /></div>
              <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">We will email a 6-digit code to prove it is really you. Works on any new phone.</p>
              {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-green-700 disabled:opacity-50">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending...</> : <>Send code <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
              <div className="flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3"><MailCheck className="h-5 w-5 shrink-0 text-green-600" /><p className="text-sm text-green-700">Code sent to <span className="font-medium text-black">{email}</span></p></div>
              <div><label className={labelCls}>6-digit code</label><input required inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className={`${inputCls} text-center text-xl font-medium tracking-[0.5em]`} placeholder="••••••" autoFocus /></div>
              {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-green-700 disabled:opacity-50">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Verifying...</> : <>Verify & Login <ArrowRight className="h-4 w-4" /></>}
              </button>
              <div className="flex justify-between text-sm"><button type="button" onClick={handleSendOtp} className="font-medium text-green-600">Resend code</button><button type="button" onClick={() => setOtpSent(false)} className="text-neutral-500">Use a different email</button></div>
            </form>
          )}

          <div className="mt-6 flex items-center gap-3 text-xs text-neutral-300"><span className="h-px flex-1 bg-neutral-200" /> or <span className="h-px flex-1 bg-neutral-200" /></div>
          <p className="mt-6 text-center text-sm text-neutral-500">Don&apos;t have a shop? <Link href="/signup" className="font-medium text-green-600 hover:text-green-700">Create free shop</Link></p>
        </div>
      </div>
    </div>
  );
}